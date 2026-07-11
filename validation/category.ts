import { z } from "zod"
import { categorySlugRegex } from "./shared"

export const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  slug: z.string().min(1).max(200).regex(categorySlugRegex, "Slug must be lowercase alphanumeric with hyphens, optionally nested (e.g. parent/child)"),
  description: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  showOnHome: z.boolean().optional(),
})
