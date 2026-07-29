"use client"

import { useState, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"

import {
  ProductReviews,
  REVIEWS_SECTION_ID,
} from "@/components/root/product-reviews"
import type { ReviewSummary } from "@/db/query/reviews"

type ReviewItem = {
  id: string
  authorName: string
  rating: number
  title: string | null
  body: string | null
  createdAt: Date
  images?: { id: string; imageUrl: string; sortOrder: number }[]
}

type Props = {
  productId: string
  summary: ReviewSummary
  reviews: ReviewItem[]
  userReview: { id: string; rating: number; title: string | null; body: string | null; images?: { id: string; imageUrl: string; sortOrder: number }[] } | null
  canReview: boolean
}

export { REVIEWS_SECTION_ID }

function reviewKey(r: { id: string }) {
  return r.id
}

export function ProductReviewsSection({ productId, summary, reviews, userReview, canReview }: Props) {
  const router = useRouter()
  const [pendingReviews, setPendingReviews] = useState<ReviewItem[]>([])
  const [pendingUserReview, setPendingUserReview] = useState<{ id: string; rating: number; title: string | null; body: string | null; images?: { id: string; imageUrl: string; sortOrder: number }[] } | null>(null)

  const serverKeys = useMemo(() => new Set(reviews.map(reviewKey)), [reviews])

  const displayReviews = useMemo(() => {
    const freshPending = pendingReviews.filter((r) => !serverKeys.has(reviewKey(r)))
    return [...freshPending, ...reviews]
  }, [pendingReviews, reviews, serverKeys])

  const displaySummary = useMemo(() => {
    const freshPending = pendingReviews.filter((r) => !serverKeys.has(reviewKey(r)))
    if (freshPending.length === 0) return summary
    const pendingTotal = freshPending.reduce((sum, r) => sum + r.rating, 0)
    const totalCount = summary.count + freshPending.length
    return {
      count: totalCount,
      average: ((summary.average * summary.count) + pendingTotal) / totalCount,
    }
  }, [pendingReviews, summary, serverKeys])

  const displayUserReview = useMemo(() => {
    if (pendingUserReview) return pendingUserReview
    return userReview
  }, [pendingUserReview, userReview])

  const handleRefresh = useCallback(() => {
    router.refresh()
  }, [router])

  const handleCreated = useCallback((review: ReviewItem) => {
    setPendingReviews((prev) => [review, ...prev])
    setPendingUserReview({
      id: review.id,
      rating: review.rating,
      title: review.title,
      body: review.body,
      images: review.images,
    })
  }, [])

  return (
    <ProductReviews
      productId={productId}
      summary={displaySummary}
      reviews={displayReviews}
      userReview={displayUserReview}
      canReview={canReview}
      onRefresh={handleRefresh}
      onCreated={handleCreated}
    />
  )
}
