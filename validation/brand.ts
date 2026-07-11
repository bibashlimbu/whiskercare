import { z } from "zod"
import { slugRegex } from "./shared"

export const brandSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  slug: z.string().min(1).max(200).regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().nullable().optional(),
  logo: z.string().nullable().optional(),
  website: z.string().url("Website must be a valid URL").nullable().optional().or(z.literal("")),
  isActive: z.boolean().optional(),
  showOnHome: z.boolean().optional(),
})
