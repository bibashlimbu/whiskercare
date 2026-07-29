"use server"

import { and, eq } from "drizzle-orm"
import { updateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { review, reviewImage } from "@/db/schema"
import { auth } from "@/lib/auth"
import { deleteImageFile } from "@/lib/upload"
import { hasCompletedOrderForUser } from "@/db/query/orders"
import { formatZodError } from "@/validation"
import {
  createReviewSchema,
  updateReviewSchema,
  deleteReviewSchema,
} from "@/validation/review"

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    throw new Error("Unauthorized")
  }
  return session.user
}

export async function createReview(input: {
  productId: string
  rating: number
  title?: string
  body?: string
  imageUrls?: string[]
}) {
  const parsed = createReviewSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const user = await requireUser()
  const { productId, rating, title, body, imageUrls } = parsed.data

  const existing = await db
    .select({ id: review.id })
    .from(review)
    .where(and(eq(review.userId, user.id), eq(review.productId, productId)))
    .limit(1)

  if (existing.length > 0) {
    return { success: false, message: "You have already reviewed this product" }
  }

  const hasCompleted = await hasCompletedOrderForUser(user.id, productId)
  if (!hasCompleted) {
    return { success: false, message: "You can only review products from delivered orders" }
  }

  const reviewId = crypto.randomUUID()

  await db.insert(review).values({
    id: reviewId,
    productId,
    userId: user.id,
    authorName: user.name ?? "Anonymous",
    rating,
    title: title || null,
    body: body || null,
  })

  if (imageUrls && imageUrls.length > 0) {
    await db.insert(reviewImage).values(
      imageUrls.slice(0, 5).map((url, i) => ({
        id: crypto.randomUUID(),
        reviewId,
        imageUrl: url,
        sortOrder: i,
      })),
    )
  }

  updateTag(`reviews-product-${productId}`)
  updateTag(`reviews-summary-${productId}`)
  updateTag(`reviews-user-${user.id}`)

  return { success: true, reviewId }
}

export async function updateReview(input: {
  reviewId: string
  rating: number
  title?: string
  body?: string
  imageUrls?: string[]
}) {
  const parsed = updateReviewSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const user = await requireUser()
  const { reviewId, rating, title, body, imageUrls } = parsed.data

  const [existing] = await db
    .select()
    .from(review)
    .where(eq(review.id, reviewId))
    .limit(1)

  if (!existing) {
    return { success: false, message: "Review not found" }
  }

  if (existing.userId !== user.id) {
    return { success: false, message: "You can only edit your own reviews" }
  }

  await db
    .update(review)
    .set({
      rating,
      title: title || null,
      body: body || null,
    })
    .where(eq(review.id, reviewId))

  if (imageUrls !== undefined) {
    const oldImages = await db
      .select()
      .from(reviewImage)
      .where(eq(reviewImage.reviewId, reviewId))

    const newUrls = new Set(imageUrls)

    for (const img of oldImages) {
      if (!newUrls.has(img.imageUrl)) {
        await deleteImageFile(img.imageUrl)
      }
    }

    await db.delete(reviewImage).where(eq(reviewImage.reviewId, reviewId))

    if (imageUrls.length > 0) {
      await db.insert(reviewImage).values(
        imageUrls.slice(0, 5).map((url, i) => ({
          id: crypto.randomUUID(),
          reviewId,
          imageUrl: url,
          sortOrder: i,
        })),
      )
    }
  }

  updateTag(`reviews-product-${existing.productId}`)
  updateTag(`reviews-summary-${existing.productId}`)
  updateTag(`reviews-user-${user.id}`)

  return { success: true }
}

export async function deleteReview(input: { reviewId: string }) {
  const parsed = deleteReviewSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const user = await requireUser()
  const { reviewId } = parsed.data

  const [existing] = await db
    .select()
    .from(review)
    .where(eq(review.id, reviewId))
    .limit(1)

  if (!existing) {
    return { success: false, message: "Review not found" }
  }

  if (existing.userId !== user.id) {
    return { success: false, message: "You can only delete your own reviews" }
  }

  const images = await db
    .select()
    .from(reviewImage)
    .where(eq(reviewImage.reviewId, reviewId))

  await db.delete(review).where(eq(review.id, reviewId))

  for (const img of images) {
    await deleteImageFile(img.imageUrl)
  }

  updateTag(`reviews-product-${existing.productId}`)
  updateTag(`reviews-summary-${existing.productId}`)
  updateTag(`reviews-user-${user.id}`)

  return { success: true }
}
