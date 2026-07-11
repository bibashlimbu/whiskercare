import { StarIcon } from "lucide-react"

import { productReviews, getRatingSummary, REVIEWS_SECTION_ID, type Review } from "@/lib/product-reviews-data"

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <StarIcon
          key={i}
          className={`size-3.5 ${i < rating ? "fill-amber-400 text-amber-400" : "fill-muted-foreground/20 text-muted-foreground/20"}`}
        />
      ))}
    </div>
  )
}

export type { Review }

export { productReviews, getRatingSummary, REVIEWS_SECTION_ID }

export function ProductReviews() {
  const { count, average } = getRatingSummary(productReviews)

  return (
    <section id={REVIEWS_SECTION_ID} className="scroll-mt-20">
      <div className="mb-6 flex items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Customer Reviews
        </h2>
        <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm">
          <StarRating rating={Math.round(average)} />
          <span className="font-medium text-foreground">{average.toFixed(1)}</span>
          <span className="text-muted-foreground">({count} reviews)</span>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {productReviews.map((review) => (
          <div key={review.id} className="rounded-lg border border-border bg-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {review.author.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{review.author}</p>
                  <p className="text-xs text-muted-foreground">{review.date}</p>
                </div>
              </div>
              <StarRating rating={review.rating} />
            </div>
            <h4 className="mb-1 text-sm font-semibold text-foreground">{review.title}</h4>
            <p className="text-sm leading-relaxed text-muted-foreground">{review.body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
