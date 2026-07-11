import { z } from "zod"

export function formatZodError(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ")
}

export { slugRegex, categorySlugRegex, priceRegex } from "./shared"
export { productSchema, variantSchema, productPickerSearchSchema, attributesToFormValues, formValuesToAttributes } from "./product"
export { categorySchema } from "./category"
export { brandSchema } from "./brand"
export { heroCarouselSlideSchema, heroCarouselSettingsSchema } from "./hero-carousel"
export { hotPickSchema, hotPickUpdateSchema, hotPickReorderSchema } from "./hot-pick"
export { landingSectionSchema, landingSectionUpdateSchema, landingSectionReorderSchema } from "./landing-section"
export type { LandingSectionFormValues } from "./landing-section"
export { signUpSchema } from "./auth"
export type { SignUpFormValues } from "./auth"
