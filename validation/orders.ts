import { z } from "zod"
import { getActiveFieldSet, generateAddressSchema } from "@/lib/addresses/field-sets"

export const orderAddressSchema = generateAddressSchema(getActiveFieldSet())

export type OrderAddressInput = z.infer<typeof orderAddressSchema>

export const placeOrderSchema = z
  .object({
    mode: z.enum(["cart", "buy-now"]),
    // Cart mode
    cartId: z.string().optional(),
    // Buy-now mode
    productId: z.string().optional(),
    variantId: z.string().optional(),
    quantity: z.number().int().positive().optional(),
    // Address
    shippingAddress: orderAddressSchema,
    // Payment
    paymentMode: z.enum(["upfront", "pay_on_delivery"]),
    // Auth
    userId: z.string().optional(),
    guestName: z.string().trim().min(1).max(200).optional(),
    guestEmail: z.string().trim().email().max(200).optional(),
    guestPhone: z.string().trim().min(1).max(30).optional(),
  })
  .superRefine((data, ctx) => {
    // Mode-specific validation
    if (data.mode === "cart" && !data.cartId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Cart ID is required", path: ["cartId"] })
    }
    if (data.mode === "buy-now") {
      if (!data.productId) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Product ID is required", path: ["productId"] })
      if (!data.variantId) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Variant ID is required", path: ["variantId"] })
      if (!data.quantity || data.quantity < 1) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Valid quantity is required", path: ["quantity"] })
    }

    // Identity: user or guest — exactly one
    const hasUser = Boolean(data.userId)
    const hasGuest = Boolean(data.guestName) && Boolean(data.guestEmail) && Boolean(data.guestPhone)

    if (hasUser && hasGuest) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Cannot have both a user and guest details", path: ["userId"] })
      return
    }

    if (!hasUser && !hasGuest) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Either a logged-in user or complete guest details (name, email, phone) are required",
        path: ["guestEmail"],
      })
    }
  })

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>

export const findOrderTrackSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .max(200, "Email is too long"),
  orderNumber: z
    .string()
    .trim()
    .min(1, "Order number is required")
    .max(50, "Order number is too long"),
})

export const addOrderNoteSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  note: z
    .string()
    .trim()
    .min(1, "Note cannot be empty")
    .max(2000, "Note is too long (max 2000 characters)"),
})
