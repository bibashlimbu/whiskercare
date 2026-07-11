import { cacheLife, cacheTag } from "next/cache"
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm"

import { db } from "@/db"
import { brand, category, landingSection, landingSectionProduct, landingSectionRule, product, productCategory, productImage } from "@/db/schema"
import { minPriceExpr, minSalePriceExpr, discountPercentExpr, avgRatingExpr, reviewCountExpr, productWithRelations } from "@/db/query/products"
import { getWeeklyTopSellingProductIds } from "@/db/query/hot-picks"
import { getProductsByIds } from "@/db/query/products"
import type { ProductRow } from "@/db/query/products"

export type LandingSectionWithMeta = {
  id: string
  title: string
  subtitle: string | null
  slug: string | null
  type: "manual" | "rule"
  position: number
  isActive: boolean
  productLimit: number
  displayMode: "grid" | "carousel"
  columns: number
  productCount: number
  createdAt: Date
  updatedAt: Date
  rule: {
    categoryId: string | null
    categoryName: string | null
    brandIds: string[] | null
    brandNames: string[]
    minDiscountPercent: number | null
    maxDiscountPercent: number | null
    sortBy: "discount" | "newest" | "best_selling" | "price_asc"
  } | null
}

export type LandingSectionPublic = {
  id: string
  title: string
  subtitle: string | null
  position: number
  displayMode: "grid" | "carousel"
  columns: number
  products: ProductRow[]
}

export async function getLandingSections() {
  "use cache"
  cacheLife("hours")
  cacheTag("landing-sections")

  const rows = await db
    .select({
      id: landingSection.id,
      title: landingSection.title,
      subtitle: landingSection.subtitle,
      slug: landingSection.slug,
      type: landingSection.type,
      position: landingSection.position,
      isActive: landingSection.isActive,
      productLimit: landingSection.productLimit,
      displayMode: landingSection.displayMode,
      columns: landingSection.columns,
      createdAt: landingSection.createdAt,
      updatedAt: landingSection.updatedAt,
      productCount: sql<number>`(SELECT COUNT(*)::int FROM landing_section_product lsp WHERE lsp.section_id = landing_section.id)`,
    })
    .from(landingSection)
    .orderBy(asc(landingSection.position))

  const sectionIds = rows.map((r) => r.id)
  const rules = sectionIds.length > 0
    ? await db
        .select({
          sectionId: landingSectionRule.sectionId,
          categoryId: landingSectionRule.categoryId,
          brandIds: landingSectionRule.brandIds,
          minDiscountPercent: landingSectionRule.minDiscountPercent,
          maxDiscountPercent: landingSectionRule.maxDiscountPercent,
          sortBy: landingSectionRule.sortBy,
          categoryName: category.name,
        })
        .from(landingSectionRule)
        .leftJoin(category, eq(landingSectionRule.categoryId, category.id))
        .where(inArray(landingSectionRule.sectionId, sectionIds))
    : []

  const ruleMap = new Map(rules.map((r) => [r.sectionId, r]))

  const allBrandIds = Array.from(
    new Set(rules.flatMap((r) => r.brandIds ?? [])),
  )
  const brandRows = allBrandIds.length > 0
    ? await db
        .select({ id: brand.id, name: brand.name })
        .from(brand)
        .where(inArray(brand.id, allBrandIds))
    : []
  const brandNameMap = new Map(brandRows.map((b) => [b.id, b.name]))

  return rows.map((row) => {
    const ruleRow = ruleMap.get(row.id)
    const resolvedBrandIds = ruleRow?.brandIds ?? null
    return {
      ...row,
      rule: ruleRow ? {
        categoryId: ruleRow.categoryId,
        categoryName: ruleRow.categoryName ?? null,
        brandIds: resolvedBrandIds,
        brandNames: (resolvedBrandIds ?? []).map((id) => brandNameMap.get(id) ?? "").filter(Boolean),
        minDiscountPercent: ruleRow.minDiscountPercent,
        maxDiscountPercent: ruleRow.maxDiscountPercent,
        sortBy: ruleRow.sortBy,
      } : null,
    }
  }) satisfies LandingSectionWithMeta[]
}

export async function getLandingSectionById(id: string) {
  const [row] = await db
    .select()
    .from(landingSection)
    .where(eq(landingSection.id, id))
    .limit(1)

  if (!row) return null

  const products = await db
    .select({
      id: landingSectionProduct.id,
      productId: landingSectionProduct.productId,
      position: landingSectionProduct.position,
    })
    .from(landingSectionProduct)
    .where(eq(landingSectionProduct.sectionId, id))
    .orderBy(asc(landingSectionProduct.position))

  const rule = await db
    .select()
    .from(landingSectionRule)
    .where(eq(landingSectionRule.sectionId, id))
    .limit(1)
    .then((r) => r[0] ?? null)

  return {
    ...row,
    products,
    rule,
  }
}

export async function getActiveLandingSections(): Promise<LandingSectionPublic[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("landing-sections")

  const sections = await db
    .select()
    .from(landingSection)
    .where(and(eq(landingSection.isActive, true)))
    .orderBy(asc(landingSection.position))

  if (sections.length === 0) return []

  const sectionIds = sections.map((s) => s.id)

  const rules = sectionIds.length > 0
    ? await db
        .select()
        .from(landingSectionRule)
        .where(inArray(landingSectionRule.sectionId, sectionIds))
    : []

  const ruleMap = new Map(rules.map((r) => [r.sectionId, r]))

  const manualSections = sections.filter((s) => s.type === "manual")
  const ruleSections = sections.filter((s) => s.type === "rule")

  const manualProductsMap = new Map<string, ProductRow[]>()

  if (manualSections.length > 0) {
    const manualIds = manualSections.map((s) => s.id)
    const junctionRows = await db
      .select()
      .from(landingSectionProduct)
      .where(inArray(landingSectionProduct.sectionId, manualIds))
      .orderBy(asc(landingSectionProduct.position))

    const productIdsBySection = new Map<string, string[]>()
    for (const jr of junctionRows) {
      const existing = productIdsBySection.get(jr.sectionId) ?? []
      existing.push(jr.productId)
      productIdsBySection.set(jr.sectionId, existing)
    }

    for (const section of manualSections) {
      const pIds = productIdsBySection.get(section.id) ?? []
      const sliced = pIds.slice(0, section.productLimit)
      if (sliced.length > 0) {
        const rows = await getProductsByIds(sliced)
        manualProductsMap.set(section.id, rows)
      } else {
        manualProductsMap.set(section.id, [])
      }
    }
  }

  const ruleProductsMap = new Map<string, ProductRow[]>()

  for (const section of ruleSections) {
    const rule = ruleMap.get(section.id)
    if (!rule) {
      ruleProductsMap.set(section.id, [])
      continue
    }

    const conditions = [eq(product.isActive, true)]
    const limit = section.productLimit

    if (rule.categoryId) {
      const catProductIds = db
        .select({ productId: productCategory.productId })
        .from(productCategory)
        .where(eq(productCategory.categoryId, rule.categoryId))

      conditions.push(inArray(product.id, catProductIds))
    }

    if (rule.brandIds && rule.brandIds.length > 0) {
      conditions.push(inArray(product.brandId, rule.brandIds))
    }

    if (rule.minDiscountPercent != null) {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true AND pv.sale_price IS NOT NULL AND pv.sale_price::numeric < pv.price::numeric AND ROUND((1 - pv.sale_price::numeric / pv.price::numeric) * 100) >= ${rule.minDiscountPercent})`,
      )
    }

    if (rule.maxDiscountPercent != null) {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true AND pv.sale_price IS NOT NULL AND pv.sale_price::numeric < pv.price::numeric AND ROUND((1 - pv.sale_price::numeric / pv.price::numeric) * 100) <= ${rule.maxDiscountPercent})`,
      )
    }

    let orderBy

    switch (rule.sortBy) {
      case "newest":
        orderBy = [desc(product.createdAt)]
        break
      case "price_asc":
        orderBy = [sql`(SELECT MIN(COALESCE(pv.sale_price, pv.price)::numeric) FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true) ASC`]
        break
      case "best_selling": {
        const topIds = await getWeeklyTopSellingProductIds(limit)
        const topProductIds = topIds.map((t) => t.productId)
        if (topProductIds.length > 0) {
          conditions.push(inArray(product.id, topProductIds))
          orderBy = [sql`array_position(${topProductIds}::text[], ${product.id}::text)`]
        } else {
          orderBy = [desc(product.createdAt)]
        }
        break
      }
      default:
        orderBy = [sql`(SELECT MAX(ROUND((1 - pv.sale_price::numeric / pv.price::numeric) * 100)) FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true AND pv.sale_price IS NOT NULL AND pv.sale_price::numeric < pv.price::numeric) DESC NULLS LAST`]
        break
    }

    const rows = await db
      .select({
        ...productWithRelations,
        primaryImage: productImage.url,
        minPrice: minPriceExpr,
        minSalePrice: minSalePriceExpr,
        discountPercent: discountPercentExpr,
        avgRating: avgRatingExpr,
        reviewCount: reviewCountExpr,
      })
      .from(product)
      .leftJoin(brand, eq(product.brandId, brand.id))
      .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
      .where(and(...conditions))
      .orderBy(...orderBy)
      .limit(limit)

    ruleProductsMap.set(section.id, rows.map((row) => ({ ...row, primaryImage: row.primaryImage ?? null })))
  }

  const result: LandingSectionPublic[] = []

  for (const section of sections) {
    const products = section.type === "manual"
      ? (manualProductsMap.get(section.id) ?? [])
      : (ruleProductsMap.get(section.id) ?? [])

    if (products.length === 0) continue

    result.push({
      id: section.id,
      title: section.title,
      subtitle: section.subtitle,
      position: section.position,
      displayMode: section.displayMode,
      columns: section.columns,
      products,
    })
  }

  return result
}
