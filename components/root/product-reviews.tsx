import { StarIcon } from "lucide-react"
import Image from "next/image"

import { REVIEWS_SECTION_ID } from "@/lib/product-reviews-data"
import { ReviewForm } from "@/components/root/review-form"
import type { ReviewSummary } from "@/db/query/reviews"

export { REVIEWS_SECTION_ID }

export type ReviewItem = {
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
  onRefresh: () => void
  onCreated?: (review: ReviewItem) => void
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <StarIcon
          key={i}
          className={`size-3.5 ${i < rating ? "fill-primary text-primary" : "fill-muted-foreground/20 text-muted-foreground/20"}`}
        />
      ))}
    </div>
  )
}

function formatDate(date: Date) {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return "Today"
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`
  return `${Math.floor(diffDays / 365)} years ago`
}

export function ProductReviews({ productId, summary, reviews, userReview, canReview, onRefresh, onCreated }: Props) {
  return (
    <section id={REVIEWS_SECTION_ID} className="scroll-mt-20">
      <div className="mb-6 flex items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Customer Reviews
        </h2>
        {summary.count > 0 && (
          <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm">
            <StarRating rating={Math.round(summary.average)} />
            <span className="font-medium text-foreground">{summary.average.toFixed(1)}</span>
            <span className="text-muted-foreground">({summary.count} reviews)</span>
          </div>
        )}
      </div>

      {(canReview || userReview) && (
        <div className="mb-6">
          <ReviewForm
            productId={productId}
            existingReview={userReview}
            onSaved={onRefresh}
            onCreated={onCreated}
          />
        </div>
      )}

      <div className="flex flex-col gap-4">
        {reviews.map((review) => (
          <div key={review.id} className="rounded-lg border border-border bg-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {review.authorName.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{review.authorName}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</p>
                </div>
              </div>
              <StarRating rating={review.rating} />
            </div>
            {review.title && (
              <h4 className="mb-1 text-sm font-semibold text-foreground">{review.title}</h4>
            )}
            {review.body && (
              <p className="text-sm leading-relaxed text-muted-foreground">{review.body}</p>
            )}
            {review.images && review.images.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {review.images.map((img) => (
                  <div
                    key={img.id}
                    className="relative size-20 overflow-hidden rounded-lg border border-border"
                  >
                    <Image
                      src={img.imageUrl}
                      alt="Review photo"
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {reviews.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No reviews yet. Be the first to share your thoughts!
          </p>
        )}
      </div>
    </section>
  )
}
