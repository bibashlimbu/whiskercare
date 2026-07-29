"use client"

import { useState, useCallback } from "react"
import {
  StarIcon,
  MessageSquareIcon,
  CheckCircleIcon,
  PencilIcon,
  ImageIcon,
} from "lucide-react"
import Image from "next/image"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { ReviewForm } from "@/components/root/review-form"

type OrderItem = {
  id: string
  productId: string
  productName: string
  variantName: string | null
}

type ExistingReview = {
  id: string
  productId: string
  rating: number
  title: string | null
  body: string | null
  createdAt: Date
  images?: { id: string; imageUrl: string; sortOrder: number }[]
}

type Props = {
  items: OrderItem[]
  existingReviews: Record<string, ExistingReview | null>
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

function ReviewCard({
  review,
}: {
  review: ExistingReview
}) {
  return (
    <>
      <div className="flex items-center gap-2">
        <div className="flex">
          {Array.from({ length: 5 }, (_, i) => (
            <StarIcon
              key={i}
              className={`size-3.5 ${i < review.rating ? "fill-primary text-primary" : "fill-muted-foreground/20 text-muted-foreground/20"}`}
            />
          ))}
        </div>
        <span className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</span>
      </div>
      {review.title && (
        <p className="mt-1 text-sm font-medium text-foreground">{review.title}</p>
      )}
      {review.body && (
        <p className="mt-0.5 text-sm text-muted-foreground line-clamp-2">{review.body}</p>
      )}
      {review.images && review.images.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {review.images.slice(0, 3).map((img) => (
            <div
              key={img.id}
              className="relative size-10 overflow-hidden rounded-md border border-border"
            >
              <Image
                src={img.imageUrl}
                alt="Review photo"
                fill
                sizes="40px"
                className="object-cover"
              />
            </div>
          ))}
          {review.images.length > 3 && (
            <div className="flex size-10 items-center justify-center rounded-md border border-border bg-muted text-xs text-muted-foreground">
              <ImageIcon className="mr-1 size-3" />
              +{review.images.length - 3}
            </div>
          )}
        </div>
      )}
    </>
  )
}

function ReviewDialog({
  item,
  existingReview,
  onSaved,
  onCreated,
  onDeleted,
}: {
  item: OrderItem
  existingReview: ExistingReview | null
  onSaved: () => void
  onCreated: (review: {
    id: string
    authorName: string
    rating: number
    title: string | null
    body: string | null
    createdAt: Date
    images?: { id: string; imageUrl: string; sortOrder: number }[]
  }) => void
  onDeleted: () => void
}) {
  const [submitted, setSubmitted] = useState(false)

  const handleSaved = useCallback(() => {
    setSubmitted(true)
    onSaved()
  }, [onSaved])

  const handleCloseSuccess = useCallback(() => {
    onSaved()
  }, [onSaved])

  if (submitted) {
    return (
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircleIcon className="size-12 text-emerald-500" />
            <DialogTitle className="text-lg">Review Submitted</DialogTitle>
            <DialogDescription>
              Your review for <span className="font-medium text-foreground">{item.productName}</span> has been submitted.
            </DialogDescription>
          </div>
        </DialogHeader>
        <Button variant="outline" onClick={handleCloseSuccess} className="w-full rounded-full">
          Close
        </Button>
      </DialogContent>
    )
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <StarIcon className="size-4" />
          {existingReview ? "Edit Review" : "Write a Review"}: {item.productName}
        </DialogTitle>
        {item.variantName && (
          <DialogDescription>{item.variantName}</DialogDescription>
        )}
      </DialogHeader>
      <div className="max-h-[70vh] overflow-y-auto px-px">
        <ReviewForm
          productId={item.productId}
          existingReview={existingReview}
          onSaved={handleSaved}
          onCreated={(review) => {
            onCreated(review)
            setSubmitted(true)
          }}
          onDeleted={onDeleted}
        />
      </div>
    </DialogContent>
  )
}

export function OrderConfirmationReviews({ items, existingReviews: initialReviews }: Props) {
  const [openProductId, setOpenProductId] = useState<string | null>(null)
  const [dialogKeys, setDialogKeys] = useState<Record<string, number>>({})
  const [reviews, setReviews] = useState(initialReviews)

  const handleOpen = useCallback((productId: string) => {
    setDialogKeys((prev) => ({ ...prev, [productId]: (prev[productId] ?? 0) + 1 }))
    setOpenProductId(productId)
  }, [])

  const handleClose = useCallback(() => {
    setOpenProductId(null)
  }, [])

  const handleCreated = useCallback((review: { id: string; productId: string; rating: number; title: string | null; body: string | null; createdAt: Date; images?: { id: string; imageUrl: string; sortOrder: number }[] }) => {
    setReviews((prev) => ({
      ...prev,
      [review.productId]: {
        id: review.id,
        productId: review.productId,
        rating: review.rating,
        title: review.title,
        body: review.body,
        createdAt: review.createdAt,
        images: review.images ?? [],
      },
    }))
  }, [])

  const handleDeleted = useCallback((productId: string) => {
    setReviews((prev) => ({ ...prev, [productId]: null }))
    setOpenProductId(null)
  }, [])

  return (
    <div className="mt-8 rounded-xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
        <MessageSquareIcon className="size-5" />
        Review Your Purchases
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Share your feedback on the products you received.
      </p>

      <div className="mt-4 divide-y divide-border">
        {items.map((item) => {
          const review = reviews[item.productId]

          return (
            <div
              key={item.id}
              className="flex flex-col gap-3 py-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {item.productName}
                  </p>
                  {item.variantName && (
                    <p className="text-xs text-muted-foreground truncate">
                      {item.variantName}
                    </p>
                  )}
                </div>
                <Dialog
                  open={openProductId === item.productId}
                  onOpenChange={(open) => {
                    if (open) {
                      handleOpen(item.productId)
                    } else {
                      handleClose()
                    }
                  }}
                >
                  <Button
                    variant={review ? "outline" : "default"}
                    size="sm"
                    className="shrink-0 rounded-full"
                    onClick={() => handleOpen(item.productId)}
                  >
                    {review ? (
                      <>
                        <PencilIcon className="mr-1.5 size-3.5" />
                        Edit Review
                      </>
                    ) : (
                      <>
                        <StarIcon className="mr-1.5 size-3.5" />
                        Write a Review
                      </>
                    )}
                  </Button>
                  <ReviewDialog
                    key={dialogKeys[item.productId] ?? 0}
                    item={item}
                    existingReview={review}
                    onSaved={handleClose}
                    onCreated={(r) => handleCreated({ ...r, productId: item.productId })}
                    onDeleted={() => handleDeleted(item.productId)}
                  />
                </Dialog>
              </div>

              {review && <ReviewCard review={review} />}
            </div>
          )
        })}
      </div>
    </div>
  )
}
