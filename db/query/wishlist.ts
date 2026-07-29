import { and, desc, eq, sql } from "drizzle-orm"

import { db } from "@/db"
import { brand, product, productImage, productVariant, wishlistItem } from "@/db/schema"

const minPriceExpr = sql<string>`COALESCE((SELECT MIN(pv.price::numeric)::text FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true), '0')`
const minSalePriceExpr = sql<string | null>`(SELECT MIN(pv.sale_price::numeric)::text FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true AND pv.sale_price IS NOT NULL AND pv.sale_price::numeric < pv.price::numeric)`
const avgRatingExpr = sql<number | null>`(SELECT ROUND(AVG(r.rating)::numeric, 1)::float8 FROM review r WHERE r.product_id = product.id)`
const reviewCountExpr = sql<number>`(SELECT COUNT(*) FROM review r WHERE r.product_id = product.id)`
const firstVariantIdExpr = sql<string | null>`(SELECT pv.id FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true ORDER BY pv.sort_order, pv.id LIMIT 1)`


export type WishlistItemWithProduct = {
  productId: string
  createdAt: Date
  product: {
    id: string
    name: string
    slug: string
    currency: string
    brandId: string | null
    brandName: string | null
    brandSlug: string | null
    isActive: boolean
    isFeatured: boolean
    tags: string[]
    primaryImage: string | null
    minPrice: string
    minSalePrice: string | null
    avgRating: number | null
    reviewCount: number
    firstVariantId: string | null
  }
  savedVariant: {
    id: string
    name: string
    price: string
    salePrice: string | null
    stockQuantity: number
    isActive: boolean
  } | null
}

export type WishlistPaginatedResult = {
  items: WishlistItemWithProduct[]
  total: number
  totalPages: number
  page: number
}

export async function getWishlistProducts(
  userId: string,
  { page = 1, pageSize = 5 }: { page?: number; pageSize?: number } = {},
): Promise<WishlistPaginatedResult> {
  const countRows = await db
    .select({ count: sql<number>`count(*)` })
    .from(wishlistItem)
    .where(eq(wishlistItem.userId, userId))

  const total = Number(countRows[0]?.count ?? 0)
  const totalPages = Math.ceil(total / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const offset = (safePage - 1) * pageSize

  const rows = await db
    .select({
      wishlistProductId: wishlistItem.productId,
      wishlistVariantId: wishlistItem.variantId,
      wishlistCreatedAt: wishlistItem.createdAt,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      productCurrency: product.currency,
      productBrandId: product.brandId,
      brandName: brand.name,
      brandSlug: brand.slug,
      productIsActive: product.isActive,
      productIsFeatured: product.isFeatured,
      productTags: product.tags,
      primaryImage: productImage.url,
      minPrice: minPriceExpr,
      minSalePrice: minSalePriceExpr,
      avgRating: avgRatingExpr,
      reviewCount: reviewCountExpr,
      firstVariantId: firstVariantIdExpr,
      savedVariantId: productVariant.id,
      savedVariantName: productVariant.name,
      savedVariantPrice: productVariant.price,
      savedVariantSalePrice: productVariant.salePrice,
      savedVariantStockQuantity: productVariant.stockQuantity,
      savedVariantIsActive: productVariant.isActive,
    })
    .from(wishlistItem)
    .innerJoin(product, eq(wishlistItem.productId, product.id))
    .leftJoin(brand, eq(product.brandId, brand.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .leftJoin(productVariant, eq(wishlistItem.variantId, productVariant.id))
    .where(eq(wishlistItem.userId, userId))
    .orderBy(desc(wishlistItem.createdAt))
    .limit(pageSize)
    .offset(offset)

  const items = rows.map((r) => ({
    productId: r.wishlistProductId,
    createdAt: r.wishlistCreatedAt,
    product: {
      id: r.productId,
      name: r.productName,
      slug: r.productSlug,
      currency: r.productCurrency,
      brandId: r.productBrandId,
      brandName: r.brandName,
      brandSlug: r.brandSlug,
      isActive: r.productIsActive,
      isFeatured: r.productIsFeatured,
      tags: r.productTags,
      primaryImage: r.primaryImage ?? null,
      minPrice: r.minPrice,
      minSalePrice: r.minSalePrice,
      avgRating: r.avgRating,
      reviewCount: r.reviewCount,
      firstVariantId: r.firstVariantId ?? null,
    },
    savedVariant: r.savedVariantId
      ? {
          id: r.savedVariantId,
          name: r.savedVariantName!,
          price: r.savedVariantPrice!,
          salePrice: r.savedVariantSalePrice ?? null,
          stockQuantity: r.savedVariantStockQuantity!,
          isActive: r.savedVariantIsActive!,
        }
      : null,
  }))

  return { items, total, totalPages, page: safePage }
}
