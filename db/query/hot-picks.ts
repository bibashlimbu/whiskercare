import { cacheLife, cacheTag } from "next/cache"
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm"

import { db } from "@/db"
import { brand, hotPick, order, orderItem, product, productImage } from "@/db/schema"
import { minPriceExpr, minSalePriceExpr, avgRatingExpr, reviewCountExpr, productWithRelations } from "@/db/query/products"
import type { ProductRow } from "@/db/query/products"

export type HotPickProduct = ProductRow & {
  position: number
  hotPickActive: boolean
}

export type AutoPickItem = ProductRow & {
  weeklySold: number
}

export type CombinedList = {
  title: string
  combined: HotPickProduct[]
}

export async function getWeeklyTopSellingProductIds(limit = 8) {
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const rows = await db
    .select({
      productId: orderItem.productId,
      totalSold: sql<number>`cast(coalesce(sum(${orderItem.quantity}), 0) as integer)`,
    })
    .from(orderItem)
    .innerJoin(order, eq(orderItem.orderId, order.id))
    .where(and(eq(order.status, "confirmed"), gte(order.createdAt, sevenDaysAgo)))
    .groupBy(orderItem.productId)
    .orderBy(desc(sql`cast(coalesce(sum(${orderItem.quantity}), 0) as integer)`))
    .limit(limit)

  return rows
}

export async function getHotPicksCombinedList(): Promise<CombinedList> {
  "use cache"
  cacheLife("hours")
  cacheTag("products")

  const manualRows = await db
    .select({
      ...productWithRelations,
      primaryImage: productImage.url,
      minPrice: minPriceExpr,
      minSalePrice: minSalePriceExpr,
      avgRating: avgRatingExpr,
      reviewCount: reviewCountExpr,
      position: hotPick.position,
      hotPickActive: hotPick.isActive,
      hotPickLabel: hotPick.label,
    })
    .from(hotPick)
    .innerJoin(product, eq(hotPick.productId, product.id))
    .leftJoin(brand, eq(product.brandId, brand.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .where(and(eq(hotPick.isActive, true), eq(product.isActive, true)))
    .orderBy(asc(hotPick.position))

  const titledRow = manualRows.find((r) => r.hotPickLabel != null)
  const title = titledRow ? (titledRow.hotPickLabel ?? "Hot Picks of the Week") : "Hot Picks of the Week"

  const manualProducts: HotPickProduct[] = manualRows.map((row) => ({
    ...row,
    primaryImage: row.primaryImage ?? null,
  }))

  const manualProductIds = new Set(manualRows.map((r) => r.id))
  const topSellers = await getWeeklyTopSellingProductIds(8)
  const autoIds = topSellers
    .filter((s) => !manualProductIds.has(s.productId))
    .map((s) => s.productId)

  if (autoIds.length === 0) {
    return { title, combined: manualProducts }
  }

  const autoRows = await db
    .select({
      ...productWithRelations,
      primaryImage: productImage.url,
      minPrice: minPriceExpr,
      minSalePrice: minSalePriceExpr,
      avgRating: avgRatingExpr,
      reviewCount: reviewCountExpr,
    })
    .from(product)
    .leftJoin(brand, eq(product.brandId, brand.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .where(and(eq(product.isActive, true), inArray(product.id, autoIds)))

  const autoProducts: HotPickProduct[] = autoIds
    .map((id) => autoRows.find((r) => r.id === id))
    .filter((r): r is NonNullable<typeof r> => r != null)
    .map((row, idx) => ({
      ...row,
      primaryImage: row.primaryImage ?? null,
      position: 1000 + idx,
      hotPickActive: true,
    }))

  return {
    title,
    combined: [...manualProducts, ...autoProducts],
  }
}

export async function getHotPicksPublic(page = 1, pageSize = 10) {
  const { title, combined } = await getHotPicksCombinedList()

  if (combined.length === 0) return { title: null, products: [] as HotPickProduct[], total: 0, hasMore: false }

  const total = combined.length
  const start = (page - 1) * pageSize
  const end = start + pageSize
  const products = combined.slice(start, end)

  return {
    title,
    products,
    page,
    pageSize,
    total,
    hasMore: end < total,
  }
}

export async function getHotPicksManager({ page = 1, pageSize = 10 }: { page?: number; pageSize?: number } = {}) {
  const allHotPicks = await db
    .select({ id: hotPick.id, productId: hotPick.productId, label: hotPick.label })
    .from(hotPick)
    .orderBy(asc(hotPick.position))

  const total = allHotPicks.length
  const totalPages = Math.ceil(total / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const offset = (safePage - 1) * pageSize
  const pageIds = allHotPicks.slice(offset, offset + pageSize).map((r) => r.id)

  const manualRows =
    pageIds.length > 0
      ? await db
          .select({
            ...productWithRelations,
            primaryImage: productImage.url,
            minPrice: minPriceExpr,
            minSalePrice: minSalePriceExpr,
            avgRating: avgRatingExpr,
            reviewCount: reviewCountExpr,
            position: hotPick.position,
            hotPickId: hotPick.id,
            hotPickActive: hotPick.isActive,
            hotPickLabel: hotPick.label,
          })
          .from(hotPick)
          .innerJoin(product, eq(hotPick.productId, product.id))
          .leftJoin(brand, eq(product.brandId, brand.id))
          .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
          .where(inArray(hotPick.id, pageIds))
          .orderBy(asc(hotPick.position))
      : []

  const manual = manualRows.map((row) => ({
    ...row,
    primaryImage: row.primaryImage ?? null,
  }))

  const allIds = allHotPicks.map((r) => r.id)
  const allProductIds = allHotPicks.map((r) => r.productId)
  const titledPick = allHotPicks.find((p) => p.label != null)
  const label = titledPick?.label ?? "Hot Picks of the Week"
  const firstPickId = allHotPicks[0]?.id ?? null

  const manualProductIdsSet = new Set(allProductIds)
  const topSellers = await getWeeklyTopSellingProductIds(8)
  const autoIds = topSellers
    .filter((s) => !manualProductIdsSet.has(s.productId))
    .map((s) => s.productId)

  if (autoIds.length === 0) return { manual, auto: [] as AutoPickItem[], total, totalPages, label, firstPickId, allIds, allProductIds }

  const autoRows = await db
    .select({
      ...productWithRelations,
      primaryImage: productImage.url,
      minPrice: minPriceExpr,
      minSalePrice: minSalePriceExpr,
      avgRating: avgRatingExpr,
      reviewCount: reviewCountExpr,
    })
    .from(product)
    .leftJoin(brand, eq(product.brandId, brand.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .where(and(eq(product.isActive, true), inArray(product.id, autoIds)))

  const soldMap = new Map(topSellers.map((s) => [s.productId, s.totalSold]))

  const auto: AutoPickItem[] = autoIds
    .map((id) => autoRows.find((r) => r.id === id))
    .filter((r): r is NonNullable<typeof r> => r != null)
    .map((row) => ({
      ...row,
      primaryImage: row.primaryImage ?? null,
      weeklySold: soldMap.get(row.id) ?? 0,
    }))

  return { manual, auto, total, totalPages, label, firstPickId, allIds, allProductIds }
}
