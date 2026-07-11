import { z } from "zod"
import { slugRegex, priceRegex } from "./shared"

export const productSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  slug: z.string().min(1).max(200).regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens"),
  currency: z.enum(["INR", "USD", "NPR", "EUR", "GBP"]).optional(),
  brandId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  categoryIds: z.array(z.string()).optional(),
  description: z.string().max(50000, "Description must be 50000 characters or less").nullable().optional(),
  features: z.string().max(50000, "Features must be 50000 characters or less").nullable().optional(),
  moreInformation: z.string().max(50000, "More information must be 50000 characters or less").nullable().optional(),
})

export type VariantAttributes = Record<string, string>

export const variantSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  shortDescription: z.string().nullable().optional(),
  sku: z.string().nullable().optional(),
  price: z.string().min(1, "Price is required").regex(priceRegex, "Price must be a valid number (e.g. 10.99)"),
  salePrice: z.string().regex(priceRegex, "Sale price must be a valid number").nullable().optional(),
  weight: z.string().nullable().optional(),
  stockQuantity: z.number().int().min(0, "Stock must be 0 or greater").optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  attributes: z.record(z.string(), z.string()).optional(),
})

export type VariantFormValues = z.infer<typeof variantSchema>

export function attributesToFormValues(attrs: VariantAttributes | null | undefined): { key: string; value: string }[] {
  if (!attrs) return []
  return Object.entries(attrs).map(([key, value]) => ({ key, value }))
}

export const productPickerSearchSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(100).optional().default(10),
})

export function formValuesToAttributes(values: { key: string; value: string }[]): VariantAttributes {
  const result: VariantAttributes = {}
  for (const { key, value } of values) {
    const trimmedKey = key.trim()
    const trimmedValue = value.trim()
    if (trimmedKey) {
      result[trimmedKey] = trimmedValue
    }
  }
  return result
}
