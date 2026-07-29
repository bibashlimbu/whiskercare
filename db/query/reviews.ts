import { cacheLife, cacheTag } from "next/cache"
import { and, avg, count, desc, eq, asc, inArray } from "drizzle-orm"

import { db } from "@/db"
import { review, product, productImage, reviewImage } from "@/db/schema"

export type ReviewImage = {
  id: string
  imageUrl: string
  sortOrder: number
}

export type ReviewWithProduct = {
  id: string
  productId: string
  userId: string | null
  authorName: string
  rating: number
  title: string | null
  body: string | null
  createdAt: Date
  images: ReviewImage[]
  product: {
    id: string
    name: string
    slug: string
    primaryImage: string | null
  }
}

export type ReviewSummary = {
  count: number
  average: number
}

export async function getReviewSummary(productId: string): Promise<ReviewSummary> {
  "use cache"
  cacheTag(`reviews-summary-${productId}`)
  cacheLife("hours")

  const [row] = await db
    .select({
      count: count(),
      average: avg(review.rating),
    })
    .from(review)
    .where(eq(review.productId, productId))

  return {
    count: Number(row?.count ?? 0),
    average: Number(row?.average ?? 0),
  }
}

export async function getReviewsForProduct(productId: string) {
  "use cache"
  cacheTag(`reviews-product-${productId}`)
  cacheLife("hours")

  const rows = await db
    .select({
      id: review.id,
      productId: review.productId,
      userId: review.userId,
      authorName: review.authorName,
      rating: review.rating,
      title: review.title,
      body: review.body,
      createdAt: review.createdAt,
    })
    .from(review)
    .where(eq(review.productId, productId))
    .orderBy(desc(review.createdAt))

  const reviewIds = rows.map((r) => r.id)
  const images = reviewIds.length > 0
    ? await db
        .select({
          reviewId: reviewImage.reviewId,
          id: reviewImage.id,
          imageUrl: reviewImage.imageUrl,
          sortOrder: reviewImage.sortOrder,
        })
        .from(reviewImage)
        .where(
          reviewIds.length === 1
            ? eq(reviewImage.reviewId, reviewIds[0])
            : undefined,
        )
        .orderBy(asc(reviewImage.sortOrder))
    : []

  const imagesByReview = new Map<string, ReviewImage[]>()
  for (const img of images) {
    const list = imagesByReview.get(img.reviewId) ?? []
    list.push({ id: img.id, imageUrl: img.imageUrl, sortOrder: img.sortOrder })
    imagesByReview.set(img.reviewId, list)
  }

  return rows.map((r) => ({
    ...r,
    images: imagesByReview.get(r.id) ?? [],
  }))
}

export async function getReviewsForUser(userId: string): Promise<ReviewWithProduct[]> {
  "use cache"
  cacheTag(`reviews-user-${userId}`)
  cacheLife("hours")

  const rows = await db
    .select({
      id: review.id,
      productId: review.productId,
      userId: review.userId,
      authorName: review.authorName,
      rating: review.rating,
      title: review.title,
      body: review.body,
      createdAt: review.createdAt,
      productName: product.name,
      productSlug: product.slug,
      productImage: productImage.url,
    })
    .from(review)
    .innerJoin(product, eq(review.productId, product.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .where(eq(review.userId, userId))
    .orderBy(desc(review.createdAt))

  const reviewIds = rows.map((r) => r.id)
  const images = reviewIds.length > 0
    ? await db
        .select({
          reviewId: reviewImage.reviewId,
          id: reviewImage.id,
          imageUrl: reviewImage.imageUrl,
          sortOrder: reviewImage.sortOrder,
        })
        .from(reviewImage)
        .where(
          reviewIds.length === 1
            ? eq(reviewImage.reviewId, reviewIds[0])
            : undefined,
        )
        .orderBy(asc(reviewImage.sortOrder))
    : []

  const imagesByReview = new Map<string, ReviewImage[]>()
  for (const img of images) {
    const list = imagesByReview.get(img.reviewId) ?? []
    list.push({ id: img.id, imageUrl: img.imageUrl, sortOrder: img.sortOrder })
    imagesByReview.set(img.reviewId, list)
  }

  return rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    userId: r.userId,
    authorName: r.authorName,
    rating: r.rating,
    title: r.title,
    body: r.body,
    createdAt: r.createdAt,
    images: imagesByReview.get(r.id) ?? [],
    product: {
      id: r.productId,
      name: r.productName,
      slug: r.productSlug,
      primaryImage: r.productImage ?? null,
    },
  }))
}

export async function getUserReviewForProduct(userId: string, productId: string) {
  const [row] = await db
    .select()
    .from(review)
    .where(and(eq(review.userId, userId), eq(review.productId, productId)))
    .limit(1)

  if (!row) return null

  const images = await db
    .select()
    .from(reviewImage)
    .where(eq(reviewImage.reviewId, row.id))
    .orderBy(asc(reviewImage.sortOrder))

  return {
    ...row,
    images: images.map((img) => ({ id: img.id, imageUrl: img.imageUrl, sortOrder: img.sortOrder })),
  }
}

export async function getUserReviewsForProducts(
  userId: string,
  productIds: string[],
): Promise<Record<string, {
  id: string
  productId: string
  rating: number
  title: string | null
  body: string | null
  createdAt: Date
  images: { id: string; imageUrl: string; sortOrder: number }[]
} | null>> {
  if (productIds.length === 0) return {}

  const rows = await db
    .select()
    .from(review)
    .where(and(eq(review.userId, userId), inArray(review.productId, productIds)))

  if (rows.length === 0) return Object.fromEntries(productIds.map((id) => [id, null]))

  const reviewIds = rows.map((r) => r.id)
  const allImages = await db
    .select()
    .from(reviewImage)
    .where(inArray(reviewImage.reviewId, reviewIds))
    .orderBy(asc(reviewImage.sortOrder))

  const imagesByReview = new Map<string, { id: string; imageUrl: string; sortOrder: number }[]>()
  for (const img of allImages) {
    const list = imagesByReview.get(img.reviewId) ?? []
    list.push({ id: img.id, imageUrl: img.imageUrl, sortOrder: img.sortOrder })
    imagesByReview.set(img.reviewId, list)
  }

  type ReviewEntry = {
    id: string
    productId: string
    rating: number
    title: string | null
    body: string | null
    createdAt: Date
    images: { id: string; imageUrl: string; sortOrder: number }[]
  }

  const result: Record<string, ReviewEntry | null> = {}
  for (const id of productIds) {
    result[id] = null
  }

  for (const row of rows) {
    result[row.productId] = {
      id: row.id,
      productId: row.productId,
      rating: row.rating,
      title: row.title,
      body: row.body,
      createdAt: row.createdAt,
      images: imagesByReview.get(row.id) ?? [],
    }
  }

  return result
}
