"use client"

import { useState, useTransition } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { StarIcon, Loader2Icon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { ReviewImageUpload } from "@/components/shared/review-image-upload"
import { createReview, updateReview, deleteReview } from "@/actions/reviews"
import { ConfirmDialog } from "@/components/admin/confirm-delete-dialog"
import { cn } from "@/lib/utils"
import { reviewFormSchema, type ReviewFormValues } from "@/validation/review"

type ExistingReview = {
  id: string
  rating: number
  title: string | null
  body: string | null
  images?: { id: string; imageUrl: string; sortOrder: number }[]
}

type Props = {
  productId: string
  existingReview?: ExistingReview | null
  onSaved: () => void
  onCreated?: (review: {
    id: string
    authorName: string
    rating: number
    title: string | null
    body: string | null
    createdAt: Date
    images?: { id: string; imageUrl: string; sortOrder: number }[]
  }) => void
  onDeleted?: () => void
}

export function ReviewForm({ productId, existingReview, onSaved, onCreated, onDeleted }: Props) {
  const [isPending, setIsPending] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, startDeleteTransition] = useTransition()
  const [hoveredRating, setHoveredRating] = useState(0)

  const isEditing = !!existingReview

  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    values: {
      rating: existingReview?.rating ?? 0,
      title: existingReview?.title ?? "",
      body: existingReview?.body ?? "",
      imageUrls: existingReview?.images
        ?.map((img) => img.imageUrl)
        .sort((a, b) => {
          const ai = existingReview?.images?.find((i) => i.imageUrl === a)?.sortOrder ?? 0
          const bi = existingReview?.images?.find((i) => i.imageUrl === b)?.sortOrder ?? 0
          return ai - bi
        }) ?? [],
    },
  })

  const watchedRating = useWatch({ control: form.control, name: "rating" })

  async function onSubmit(values: ReviewFormValues) {
    setIsPending(true)
    try {
      const result = isEditing
        ? await updateReview({
            reviewId: existingReview.id,
            rating: values.rating,
            title: values.title || undefined,
            body: values.body || undefined,
            imageUrls: values.imageUrls && values.imageUrls.length > 0 ? values.imageUrls : [],
          })
        : await createReview({
            productId,
            rating: values.rating,
            title: values.title || undefined,
            body: values.body || undefined,
            imageUrls: values.imageUrls && values.imageUrls.length > 0 ? values.imageUrls : undefined,
          })

      if (result.success) {
        toast.success(isEditing ? "Review updated" : "Review submitted")

        if (!isEditing && onCreated) {
          onCreated({
            id: (result as unknown as { reviewId: string }).reviewId,
            authorName: "You",
            rating: values.rating,
            title: values.title || null,
            body: values.body || null,
            createdAt: new Date(),
            images: (values.imageUrls ?? []).map((url, i) => ({ id: `temp-img-${i}`, imageUrl: url, sortOrder: i })),
          })
        }

        onSaved()
      } else {
        toast.error(result.message || "Failed to save review")
      }
    } catch {
      toast.error("Something went wrong")
    } finally {
      setIsPending(false)
    }
  }

  function handleDelete() {
    if (!existingReview) return
    setDeleteOpen(false)
    startDeleteTransition(async () => {
      try {
        const result = await deleteReview({ reviewId: existingReview.id })
        if (result.success) {
          toast.success("Review deleted")
          ;(onDeleted ?? onSaved)()
        } else {
          toast.error(result.message || "Failed to delete review")
        }
      } catch {
        toast.error("Something went wrong")
      }
    })
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
        <p className="text-sm font-medium text-foreground">
          {isEditing ? "Edit your review" : "Write a review"}
        </p>

        <FormField
          control={form.control}
          name="rating"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Rating *</FormLabel>
              <FormControl>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }, (_, i) => {
                    const activeIndex = hoveredRating > 0 ? hoveredRating : field.value
                    const isActive = i < activeIndex
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={isPending}
                        onMouseEnter={() => setHoveredRating(i + 1)}
                        onMouseLeave={() => setHoveredRating(0)}
                        onClick={() => field.onChange(i + 1)}
                        className="disabled:opacity-50"
                      >
                        <StarIcon
                          className={cn(
                            "size-6 transition-colors",
                            isActive
                              ? "fill-primary text-primary"
                              : "fill-muted-foreground/20 text-muted-foreground/20",
                          )}
                        />
                      </button>
                    )
                  })}
                  {field.value > 0 && (
                    <span className="ml-2 text-sm text-muted-foreground">{field.value}/5</span>
                  )}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title (optional)</FormLabel>
              <FormControl>
                <Input
                  placeholder="Summarize your experience"
                  maxLength={200}
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="body"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Review (optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Tell others what you think about this product"
                  maxLength={2000}
                  rows={4}
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <p className="text-right text-[11px] text-muted-foreground">
                {(field.value ?? "").length}/2000
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="imageUrls"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <ReviewImageUpload
                  value={field.value ?? []}
                  onChange={field.onChange}
                  disabled={isPending}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={isPending || watchedRating === 0} className="w-fit">
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            {isEditing ? "Update Review" : "Submit Review"}
          </Button>

          {isEditing && (
            <ConfirmDialog
              open={deleteOpen}
              onOpenChange={setDeleteOpen}
              onConfirm={handleDelete}
              title="Delete Review"
              description="This action cannot be undone. The review and its photos will be permanently removed."
              confirmLabel="Delete Review"
            >
              <Button type="button" variant="destructive" size="sm" disabled={isDeleting}>
                {isDeleting ? (
                  <Loader2Icon className="mr-1.5 size-4 animate-spin" />
                ) : (
                  <Trash2Icon className="mr-1.5 size-4" />
                )}
                Delete Review
              </Button>
            </ConfirmDialog>
          )}
        </div>
      </form>
    </Form>
  )
}
