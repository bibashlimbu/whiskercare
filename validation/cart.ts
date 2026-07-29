import { z } from "zod"

export const addToCartSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  variantId: z.string().min(1).nullable().optional(),
  quantity: z.number().int().positive("Quantity must be at least 1"),
})

export const updateCartItemQuantitySchema = z.object({
  cartItemId: z.string().min(1, "Cart item ID is required"),
  quantity: z.number().int().nonnegative("Quantity must be 0 or more"),
})

export const removeCartItemSchema = z.object({
  cartItemId: z.string().min(1, "Cart item ID is required"),
})
