import { z } from "zod"

const imageUrlsSchema = z
  .array(z.string().refine((v) => v.startsWith("/upload/") || /^https?:\/\//.test(v), "Invalid image URL"))
  .max(5, "Maximum 5 images allowed")
  .optional()

export const reviewFormSchema = z.object({
  rating: z.number().int().min(1, "Please select a rating").max(5, "Rating must be 1-5"),
  title: z.string().max(200, "Title must be 200 characters or less").optional(),
  body: z.string().max(2000, "Review must be 2000 characters or less").optional(),
  imageUrls: imageUrlsSchema,
})

export type ReviewFormValues = z.infer<typeof reviewFormSchema>

export const createReviewSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  rating: z.number().int().min(1, "Rating is required").max(5, "Rating must be 1-5"),
  title: z.string().max(200, "Title must be 200 characters or less").optional(),
  body: z.string().max(2000, "Review must be 2000 characters or less").optional(),
  imageUrls: imageUrlsSchema,
})

export const updateReviewSchema = z.object({
  reviewId: z.string().min(1, "Review ID is required"),
  rating: z.number().int().min(1, "Rating is required").max(5, "Rating must be 1-5"),
  title: z.string().max(200, "Title must be 200 characters or less").optional(),
  body: z.string().max(2000, "Review must be 2000 characters or less").optional(),
  imageUrls: imageUrlsSchema,
})

export const deleteReviewSchema = z.object({
  reviewId: z.string().min(1, "Review ID is required"),
})

export type CreateReviewInput = z.infer<typeof createReviewSchema>
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>
