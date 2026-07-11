import { z } from "zod"

export const landingSectionSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  subtitle: z.string().max(500).nullable().optional(),
  slug: z.string().max(200).nullable().optional(),
  type: z.enum(["manual", "rule"]).default("manual"),
  displayMode: z.enum(["grid", "carousel"]).default("grid"),
  columns: z.number().int().min(3).max(5).default(5),
  isActive: z.boolean().default(true),
  productLimit: z.number().int().min(1).max(50).default(8),
  productIds: z.array(z.string()).default([]),
  categoryId: z.string().nullable().optional(),
  brandIds: z.array(z.string()).nullable().optional(),
  minDiscountPercent: z.number().int().min(0).max(100).nullable().optional(),
  maxDiscountPercent: z.number().int().min(0).max(100).nullable().optional(),
  sortBy: z.enum(["discount", "newest", "best_selling", "price_asc"]).default("discount"),
})

export const landingSectionUpdateSchema = landingSectionSchema.partial()

export const landingSectionReorderSchema = z.object({
  ids: z.array(z.string()),
})

export type LandingSectionFormValues = z.infer<typeof landingSectionSchema>
