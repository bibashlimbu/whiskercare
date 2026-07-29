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
export { createReviewSchema, updateReviewSchema, deleteReviewSchema } from "./review"
export type { CreateReviewInput, UpdateReviewInput } from "./review"
export { navItemSchema } from "./navigation"
export { addToCartSchema, updateCartItemQuantitySchema, removeCartItemSchema } from "./cart"
export { orderAddressSchema, placeOrderSchema, findOrderTrackSchema, addOrderNoteSchema } from "./orders"
export type { OrderAddressInput, PlaceOrderInput } from "./orders"
export type { AddressFieldDefinition, AddressFieldSet, GeneratedAddressFields } from "@/lib/addresses/field-sets"
export { getActiveFieldSet, generateAddressSchema } from "@/lib/addresses/field-sets"
export {
  serviceSchema,
  serviceUpdateSchema,
  providerSchema,
  providerUpdateSchema,
  availabilityTemplateSchema,
  availabilityTemplateUpdateSchema,
  availabilityOverrideSchema,
  availabilityOverrideUpdateSchema,
  blackoutSchema,
  bookingDetailsSchema,
  bookingLoggedInSchema,
  bookingSchema,
  findBookingSchema,
  parseTimeToMinutes,
} from "./services"
export type { BookingDetailsInput } from "./services"
export { profileSchema, changePasswordSchema } from "./account"
export type { ProfileFormValues, ChangePasswordFormValues } from "./account"
export { updatePreferencesSchema } from "./user-preferences"
export type { UpdatePreferencesInput } from "./user-preferences"
