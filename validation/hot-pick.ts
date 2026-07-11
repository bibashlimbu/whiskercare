import { z } from "zod"

export const hotPickSchema = z.object({
  productId: z.string().min(1, "Product is required"),
})

export const hotPickUpdateSchema = z.object({
  isActive: z.boolean().optional(),
  label: z.string().max(200).nullable().optional(),
})

export const hotPickReorderSchema = z.object({
  ids: z.array(z.string()),
})
