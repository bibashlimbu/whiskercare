import { cacheLife, cacheTag } from "next/cache"
import { and, desc, eq, sql } from "drizzle-orm"

import { db } from "@/db"
import { brand, product, productImage, wishlistItem } from "@/db/schema"

const minPriceExpr = sql<string>`COALESCE((SELECT MIN(pv.price::numeric)::text FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true), '0')`
const minSalePriceExpr = sql<string | null>`(SELECT MIN(pv.sale_price::numeric)::text FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true AND pv.sale_price IS NOT NULL AND pv.sale_price::numeric < pv.price::numeric)`
const avgRatingExpr = sql<number | null>`(SELECT ROUND(AVG(r.rating)::numeric, 1)::float8 FROM review r WHERE r.product_id = product.id)`
const reviewCountExpr = sql<number>`(SELECT COUNT(*) FROM review r WHERE r.product_id = product.id)`

export async function getWishlistProductIds(userId: string): Promise<string[]> {
  "use cache"
  cacheTag(`wishlist-${userId}`)
  cacheLife("hours")

  const rows = await db
    .select({ productId: wishlistItem.productId })
    .from(wishlistItem)
    .where(eq(wishlistItem.userId, userId))

  return rows.map((r) => r.productId)
}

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
  }
}

export async function getWishlistProducts(userId: string): Promise<WishlistItemWithProduct[]> {
  "use cache"
  cacheTag(`wishlist-${userId}`)
  cacheLife("hours")

  const rows = await db
    .select({
      wishlistProductId: wishlistItem.productId,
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
    })
    .from(wishlistItem)
    .innerJoin(product, eq(wishlistItem.productId, product.id))
    .leftJoin(brand, eq(product.brandId, brand.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .where(eq(wishlistItem.userId, userId))
    .orderBy(desc(wishlistItem.createdAt))

  return rows.map((r) => ({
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
    },
  }))
}
