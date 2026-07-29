import { cacheLife, cacheTag } from "next/cache"
import { and, arrayOverlaps, asc, desc, eq, exists, gte, gt, ilike, inArray, lte, ne, not, or, SQL, sql } from "drizzle-orm"

import { db } from "@/db"
import { brand, category, product, productCategory, productImage, productVariant, review } from "@/db/schema"

export type ProductRow = {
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

export type ProductDetail = ProductRow & {
  description: string | null
  features: string | null
  moreInformation: string | null
  images: { id: string; url: string; alt: string | null; sortOrder: number; isPrimary: boolean; variantId: string | null }[]
  variants: {
    id: string
    name: string
    shortDescription: string | null
    sku: string | null
    price: string
    salePrice: string | null
    weight: string | null
    stockQuantity: number
    sortOrder: number
    isActive: boolean
    attributes: Record<string, string>
  }[]
  categories: { id: string; name: string; slug: string }[]
}

export const minPriceExpr = sql<string>`COALESCE((SELECT MIN(pv.price::numeric)::text FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true), '0')`
export const minSalePriceExpr = sql<string | null>`(SELECT MIN(pv.sale_price::numeric)::text FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true AND pv.sale_price IS NOT NULL AND pv.sale_price::numeric < pv.price::numeric)`
export const discountPercentExpr = sql<number | null>`(SELECT MAX(ROUND((1 - pv.sale_price::numeric / pv.price::numeric) * 100))::int FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true AND pv.sale_price IS NOT NULL AND pv.sale_price::numeric < pv.price::numeric)`
export const avgRatingExpr = sql<number | null>`(SELECT ROUND(AVG(r.rating)::numeric, 1)::float8 FROM review r WHERE r.product_id = product.id)`
export const reviewCountExpr = sql<number>`(SELECT COUNT(*)::int FROM review r WHERE r.product_id = product.id)`

export const productWithRelations = {
  id: product.id,
  name: product.name,
  slug: product.slug,
  currency: product.currency,
  brandId: product.brandId,
  brandName: brand.name,
  brandSlug: brand.slug,
  isActive: product.isActive,
  isFeatured: product.isFeatured,
  tags: product.tags,
  description: product.description,
  features: product.features,
  moreInformation: product.moreInformation,
}

export type ProductFilterParams = {
  categorySlug?: string
  brandId?: string
  minPrice?: number
  maxPrice?: number
  tags?: string[]
  search?: string
  stockStatus?: "in_stock" | "out_of_stock"
  minRating?: number
  sort?: "price-asc" | "price-desc" | "newest" | "name-asc" | "name-desc"
  page?: number
  pageSize?: number
}

export async function getProducts() {
  "use cache"
  cacheLife("hours")
  cacheTag("products")

  const rows = await db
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
    .orderBy(desc(product.createdAt))

  return rows.map((row) => ({
    ...row,
    primaryImage: row.primaryImage ?? null,
  })) satisfies ProductRow[]
}

export async function getProductsManager({
  search,
  categoryId,
  brandId,
  status,
  minPrice,
  maxPrice,
  stockStatus,
  page = 1,
  pageSize = 10,
}: {
  search?: string
  categoryId?: string
  brandId?: string
  status?: "all" | "active" | "inactive"
  minPrice?: number
  maxPrice?: number
  stockStatus?: "in_stock" | "out_of_stock"
  page?: number
  pageSize?: number
} = {}) {
  const conditions: SQL[] = []

  if (status === "active") {
    conditions.push(eq(product.isActive, true))
  } else if (status === "inactive") {
    conditions.push(eq(product.isActive, false))
  }

  if (brandId) {
    conditions.push(eq(product.brandId, brandId))
  }

  if (categoryId) {
    const descendantIds = await getCategoryIdDescendantIds(categoryId)
    if (descendantIds.length === 0) {
      conditions.push(sql`1 = 0`)
    } else {
      conditions.push(
        inArray(
          product.id,
          db
            .select({ productId: productCategory.productId })
            .from(productCategory)
            .where(inArray(productCategory.categoryId, descendantIds)),
        ),
      )
    }
  }

  if (search) {
    conditions.push(ilike(product.name, "%" + search + "%"))
  }

  if (minPrice !== undefined) {
    conditions.push(
      exists(
        db
          .select()
          .from(productVariant)
          .where(
            and(
              eq(productVariant.productId, product.id),
              eq(productVariant.isActive, true),
              gte(sql`COALESCE(${productVariant.salePrice}, ${productVariant.price})::numeric`, String(minPrice)),
            ),
          ),
      ),
    )
  }

  if (maxPrice !== undefined) {
    conditions.push(
      exists(
        db
          .select()
          .from(productVariant)
          .where(
            and(
              eq(productVariant.productId, product.id),
              eq(productVariant.isActive, true),
              lte(sql`COALESCE(${productVariant.salePrice}, ${productVariant.price})::numeric`, String(maxPrice)),
            ),
          ),
      ),
    )
  }

  if (stockStatus === "in_stock") {
    conditions.push(
      exists(
        db
          .select()
          .from(productVariant)
          .where(
            and(eq(productVariant.productId, product.id), eq(productVariant.isActive, true), gt(productVariant.stockQuantity, 0)),
          ),
      ),
    )
  } else if (stockStatus === "out_of_stock") {
    conditions.push(
      not(
        exists(
          db
            .select()
            .from(productVariant)
            .where(
              and(eq(productVariant.productId, product.id), eq(productVariant.isActive, true), gt(productVariant.stockQuantity, 0)),
            ),
        ),
      ),
    )
  }

  const whereClause = conditions.length ? and(...conditions) : undefined

  const totalResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(product)
    .where(whereClause)

  const total = Number(totalResult[0].count)
  const totalPages = Math.ceil(total / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const offset = (safePage - 1) * pageSize

  const rows = await db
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
    .where(whereClause)
    .orderBy(desc(product.createdAt))
    .limit(pageSize)
    .offset(offset)

  return {
    products: rows.map((row) => ({
      ...row,
      primaryImage: row.primaryImage ?? null,
    })) satisfies ProductRow[],
    total,
    totalPages,
    page: safePage,
    pageSize,
  }
}

export async function getProductById(id: string) {
  const [row] = await db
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
    .where(eq(product.id, id))
    .limit(1)

  if (!row) return null

  const images = await db
    .select({
      id: productImage.id,
      url: productImage.url,
      alt: productImage.alt,
      sortOrder: productImage.sortOrder,
      isPrimary: productImage.isPrimary,
      variantId: productImage.variantId,
    })
    .from(productImage)
    .where(eq(productImage.productId, id))
    .orderBy(asc(productImage.sortOrder))

  const variants = await db
    .select()
    .from(productVariant)
    .where(eq(productVariant.productId, id))
    .orderBy(asc(productVariant.sortOrder))

  const cats = await db
    .select({ id: category.id, name: category.name, slug: category.slug })
    .from(productCategory)
    .innerJoin(category, eq(productCategory.categoryId, category.id))
    .where(eq(productCategory.productId, id))

  return {
    ...row,
    primaryImage: row.primaryImage ?? null,
    images,
    variants,
    categories: cats,
  } satisfies ProductDetail
}

export async function getProductBySlug(slug: string) {
  const [row] = await db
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
    .where(and(eq(product.slug, slug), eq(product.isActive, true)))
    .limit(1)

  if (!row) return null

  const images = await db
    .select({
      id: productImage.id,
      url: productImage.url,
      alt: productImage.alt,
      sortOrder: productImage.sortOrder,
      isPrimary: productImage.isPrimary,
      variantId: productImage.variantId,
    })
    .from(productImage)
    .where(eq(productImage.productId, row.id))
    .orderBy(asc(productImage.sortOrder))

  const variants = await db
    .select()
    .from(productVariant)
    .where(and(eq(productVariant.productId, row.id), eq(productVariant.isActive, true)))
    .orderBy(asc(productVariant.sortOrder))

  const cats = await db
    .select({ id: category.id, name: category.name, slug: category.slug })
    .from(productCategory)
    .innerJoin(category, eq(productCategory.categoryId, category.id))
    .where(eq(productCategory.productId, row.id))

  return {
    ...row,
    primaryImage: row.primaryImage ?? null,
    images,
    variants,
    categories: cats,
  } satisfies ProductDetail
}

async function getCategorySlugDescendantIds(slug: string): Promise<string[]> {
  const [start] = await db
    .select({ id: category.id })
    .from(category)
    .where(eq(category.slug, slug))
    .limit(1)

  if (!start) return []

  const all = await db
    .select({ id: category.id, parentId: category.parentId })
    .from(category)

  const childrenByParent = new Map<string | null, string[]>()
  for (const row of all) {
    const arr = childrenByParent.get(row.parentId) ?? []
    arr.push(row.id)
    childrenByParent.set(row.parentId, arr)
  }

  const ids: string[] = []
  const stack = [start.id]
  while (stack.length > 0) {
    const id = stack.pop()!
    ids.push(id)
    const children = childrenByParent.get(id) ?? []
    for (const childId of children) {
      stack.push(childId)
    }
  }

  return ids
}

async function getCategoryIdDescendantIds(id: string): Promise<string[]> {
  const [start] = await db
    .select({ id: category.id })
    .from(category)
    .where(eq(category.id, id))
    .limit(1)

  if (!start) return []

  const all = await db
    .select({ id: category.id, parentId: category.parentId })
    .from(category)

  const childrenByParent = new Map<string | null, string[]>()
  for (const row of all) {
    const arr = childrenByParent.get(row.parentId) ?? []
    arr.push(row.id)
    childrenByParent.set(row.parentId, arr)
  }

  const result: string[] = []
  const stack = [start.id]
  while (stack.length > 0) {
    const current = stack.pop()!
    result.push(current)
    for (const childId of childrenByParent.get(current) ?? []) {
      stack.push(childId)
    }
  }

  return result
}

export async function getFilteredProducts(params: ProductFilterParams) {
  "use cache"
  cacheLife("hours")
  cacheTag("products")

  const { categorySlug, brandId, minPrice, maxPrice, tags, search, stockStatus, minRating, sort, page = 1, pageSize = 20 } = params

  const conditions: SQL[] = [eq(product.isActive, true)]

  if (categorySlug) {
    const descendantIds = await getCategorySlugDescendantIds(categorySlug)

    if (descendantIds.length === 0) {
      conditions.push(sql`1 = 0`)
    } else {
      conditions.push(
        inArray(
          product.id,
          db
            .select({ productId: productCategory.productId })
            .from(productCategory)
            .where(inArray(productCategory.categoryId, descendantIds)),
        ),
      )
    }
  }

  if (brandId) {
    conditions.push(eq(product.brandId, brandId))
  }

  if (minPrice !== undefined) {
    conditions.push(
      exists(
        db
          .select()
          .from(productVariant)
          .where(
            and(
              eq(productVariant.productId, product.id),
              eq(productVariant.isActive, true),
              gte(sql`COALESCE(${productVariant.salePrice}, ${productVariant.price})::numeric`, String(minPrice)),
            ),
          ),
      ),
    )
  }

  if (maxPrice !== undefined) {
    conditions.push(
      exists(
        db
          .select()
          .from(productVariant)
          .where(
            and(
              eq(productVariant.productId, product.id),
              eq(productVariant.isActive, true),
              lte(sql`COALESCE(${productVariant.salePrice}, ${productVariant.price})::numeric`, String(maxPrice)),
            ),
          ),
      ),
    )
  }

  if (tags && tags.length > 0) {
    conditions.push(arrayOverlaps(product.tags, tags))
  }

  if (stockStatus === "in_stock") {
    conditions.push(
      exists(
        db
          .select()
          .from(productVariant)
          .where(and(eq(productVariant.productId, product.id), eq(productVariant.isActive, true), gt(productVariant.stockQuantity, 0))),
      ),
    )
  } else if (stockStatus === "out_of_stock") {
    conditions.push(
      not(
        exists(
          db
            .select()
            .from(productVariant)
            .where(and(eq(productVariant.productId, product.id), eq(productVariant.isActive, true), gt(productVariant.stockQuantity, 0))),
        ),
      ),
    )
  }

  if (minRating !== undefined) {
    conditions.push(
      gte(sql<number>`(SELECT AVG(${review.rating}) FROM ${review} WHERE ${review.productId} = ${product.id})`, minRating),
    )
  }

  if (search) {
    conditions.push(ilike(product.name, "%" + search + "%"))
  }

  const priceSortExpr = sql`(SELECT MIN(COALESCE(pv.sale_price, pv.price)::numeric) FROM product_variant pv WHERE pv.product_id = product.id AND pv.is_active = true)`

  const orderBy = (() => {
    switch (sort) {
      case "price-asc":
        return sql`${priceSortExpr} ASC`
      case "price-desc":
        return sql`${priceSortExpr} DESC`
      case "newest":
        return desc(product.createdAt)
      case "name-asc":
        return asc(product.name)
      case "name-desc":
        return desc(product.name)
      default:
        return desc(product.createdAt)
    }
  })()

  const offset = (page - 1) * pageSize

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(product)
    .where(and(...conditions))

  const total = Number(countResult[0].count)

  const rows = await db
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
    .where(and(...conditions))
    .orderBy(orderBy)
    .limit(pageSize)
    .offset(offset)

  return {
    products: rows.map((row) => ({
      ...row,
      primaryImage: row.primaryImage ?? null,
    })) satisfies ProductRow[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  }
}

export async function getFeaturedProducts() {
  "use cache"
  cacheLife("hours")
  cacheTag("products")

  const rows = await db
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
    .where(and(eq(product.isActive, true), eq(product.isFeatured, true)))
    .orderBy(desc(product.createdAt))
    .limit(8)

  return rows.map((row) => ({
    ...row,
    primaryImage: row.primaryImage ?? null,
  })) satisfies ProductRow[]
}

export async function getRelatedProducts(productId: string, categoryId?: string, brandId?: string | null, limit = 4) {
  "use cache"
  cacheLife("hours")
  cacheTag("products")

  const selectBase = {
    ...productWithRelations,
    primaryImage: productImage.url,
    minPrice: minPriceExpr,
    minSalePrice: minSalePriceExpr,
    avgRating: avgRatingExpr,
    reviewCount: reviewCountExpr,
  }

  if (categoryId) {
    const rows = await db
      .select(selectBase)
      .from(product)
      .innerJoin(productCategory, eq(productCategory.productId, product.id))
      .leftJoin(brand, eq(product.brandId, brand.id))
      .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
      .where(and(eq(product.isActive, true), ne(product.id, productId), eq(productCategory.categoryId, categoryId)))
      .orderBy(desc(product.createdAt))
      .limit(limit)

    if (rows.length > 0) {
      return rows.map((row) => ({ ...row, primaryImage: row.primaryImage ?? null })) satisfies ProductRow[]
    }
  }

  if (brandId) {
    const rows = await db
      .select(selectBase)
      .from(product)
      .leftJoin(brand, eq(product.brandId, brand.id))
      .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
      .where(and(eq(product.isActive, true), ne(product.id, productId), eq(product.brandId, brandId)))
      .orderBy(desc(product.createdAt))
      .limit(limit)

    if (rows.length > 0) {
      return rows.map((row) => ({ ...row, primaryImage: row.primaryImage ?? null })) satisfies ProductRow[]
    }
  }

  const rows = await db
    .select(selectBase)
    .from(product)
    .leftJoin(brand, eq(product.brandId, brand.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .where(and(eq(product.isActive, true), ne(product.id, productId)))
    .orderBy(desc(product.createdAt))
    .limit(limit)

  return rows.map((row) => ({ ...row, primaryImage: row.primaryImage ?? null })) satisfies ProductRow[]
}

export type ProductPickerItem = {
  id: string
  name: string
  slug: string
  primaryImage: string | null
  brandName: string | null
}

export async function getProductsByIds(ids: string[]) {
  if (ids.length === 0) return []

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
    .where(and(eq(product.isActive, true), inArray(product.id, ids)))

  const map = new Map(rows.map((r) => [r.id, r]))
  return ids
    .map((id) => map.get(id))
    .filter((r): r is NonNullable<typeof r> => r != null)
    .map((row) => ({ ...row, primaryImage: row.primaryImage ?? null })) satisfies ProductRow[]
}

export async function getProductsForPicker({
  search,
  page = 1,
  pageSize = 10,
}: {
  search?: string
  page?: number
  pageSize?: number
}) {
  const conditions: SQL[] = [eq(product.isActive, true)]

  if (search) {
    const escaped = search.replace(/[%_]/g, "\\$&")
    conditions.push(
      or(
        ilike(product.name, `%${escaped}%`),
        ilike(brand.name, `%${escaped}%`),
      ) as SQL,
    )
  }

  const [countResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(product)
    .leftJoin(brand, eq(product.brandId, brand.id))
    .where(and(...conditions))

  const total = Number(countResult.count)
  const totalPages = Math.ceil(total / pageSize)
  const offset = (page - 1) * pageSize

  const rows = await db
    .select({
      id: product.id,
      name: product.name,
      slug: product.slug,
      primaryImage: productImage.url,
      brandName: brand.name,
    })
    .from(product)
    .leftJoin(brand, eq(product.brandId, brand.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .where(and(...conditions))
    .orderBy(asc(product.name))
    .limit(pageSize)
    .offset(offset)

  return {
    products: rows.map((row) => ({ ...row, primaryImage: row.primaryImage ?? null })) satisfies ProductPickerItem[],
    total,
    page,
    pageSize,
    totalPages,
  }
}
