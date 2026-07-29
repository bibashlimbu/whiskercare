"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { StarIcon, PencilIcon, Trash2Icon, ImageIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/admin/confirm-delete-dialog"
import { deleteReview } from "@/actions/reviews"
import type { ReviewWithProduct } from "@/db/query/reviews"
import Image from "next/image"

type Props = {
  reviews: ReviewWithProduct[]
  onRemoved: (reviewId: string) => void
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
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function UserReviewsList({ reviews, onRemoved }: Props) {
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleDelete() {
    if (!deleteId) return
    startTransition(async () => {
      try {
        const result = await deleteReview({ reviewId: deleteId })
        if (result.success) {
          toast.success("Review deleted")
          onRemoved(deleteId)
        } else {
          toast.error(result.message || "Failed to delete review")
        }
      } catch {
        toast.error("Something went wrong")
      } finally {
        setDeleteId(null)
      }
    })
  }

  return (
    <div className="flex flex-col gap-3">
      {reviews.map((review) => (
        <div
          key={review.id}
          className="flex gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:shadow-sm"
        >
          <Link
            href={`/products/${review.product.slug}`}
            className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-20"
          >
            {review.product.primaryImage ? (
              <Image
                src={review.product.primaryImage}
                alt={review.product.name}
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground/30">
                <ImageIcon className="size-6" />
              </div>
            )}
          </Link>

          <div className="flex flex-1 flex-col justify-between min-w-0">
            <div>
              <Link
                href={`/products/${review.product.slug}`}
                className="line-clamp-1 text-sm font-medium text-foreground hover:underline"
              >
                {review.product.name}
              </Link>
              <div className="mt-1 flex items-center gap-2">
                <StarRating rating={review.rating} />
                <span className="text-xs text-muted-foreground">
                  {formatDate(review.createdAt)}
                </span>
              </div>
              {review.title && (
                <p className="mt-1.5 text-sm font-semibold text-foreground">
                  {review.title}
                </p>
              )}
              {review.body && (
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                  {review.body}
                </p>
              )}
              {review.images && review.images.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {review.images.map((img) => (
                    <div
                      key={img.id}
                      className="relative size-14 overflow-hidden rounded-lg border border-border"
                    >
                      <Image
                        src={img.imageUrl}
                        alt="Review photo"
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-2 flex items-center gap-2">
              <Button size="sm" variant="outline" asChild className="gap-1.5">
                <Link href={`/products/${review.product.slug}#customer-reviews`}>
                  <PencilIcon className="size-3.5" />
                  Edit
                </Link>
              </Button>
              <ConfirmDialog
                open={deleteId === review.id}
                onOpenChange={(open) => { if (!open) setDeleteId(null) }}
                onConfirm={handleDelete}
                itemLabel="review"
              >
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDeleteId(review.id)}
                  disabled={isPending}
                  className="gap-1.5 text-destructive hover:text-destructive"
                >
                  {isPending && deleteId === review.id ? (
                    <Loader2Icon className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2Icon className="size-3.5" />
                  )}
                  Delete
                </Button>
              </ConfirmDialog>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
