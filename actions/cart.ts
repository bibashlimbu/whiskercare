"use server"

import { and, eq, sql } from "drizzle-orm"
import { revalidateTag } from "next/cache"
import { cookies } from "next/headers"

import { db } from "@/db"
import { cart, cartItem, productVariant } from "@/db/schema"
import {
  resolveIdentity,
  getOrCreateCart,
  getCartWithItems,
  getCartItemOwner,
  mergeGuestCartIntoUser,
  type CartIdentity,
  type CartWithItems,
} from "@/db/query/cart"
import { addToCartSchema, updateCartItemQuantitySchema, removeCartItemSchema } from "@/validation/cart"
import { formatZodError } from "@/validation"
import { GUEST_CART_COOKIE, getGuestSessionId } from "@/lib/cart-cookie"

const CART_COOKIE_MAX_AGE = 90 * 24 * 60 * 60

export type { CartWithItems, CartWithItem } from "@/db/query/cart"

async function setGuestCookie(guestSessionId: string) {
  const cookieStore = await cookies()
  cookieStore.set(GUEST_CART_COOKIE, guestSessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CART_COOKIE_MAX_AGE,
  })
}

async function verifyCartItemOwnership(cartItemId: string, identity: CartIdentity): Promise<boolean> {
  const owner = await getCartItemOwner(cartItemId)
  if (!owner) return false
  if (identity.userId && owner.userId === identity.userId) return true
  if (identity.guestSessionId && owner.guestSessionId === identity.guestSessionId) return true
  return false
}

export async function getCart(): Promise<CartWithItems> {
  const identity = await resolveIdentity()
  if (!identity.userId && !identity.guestSessionId) {
    return { cartId: "", items: [], subtotal: 0, itemCount: 0 }
  }
  const existing = await getOrCreateCart(identity)
  return getCartWithItems(existing.id)
}

export async function addToCart(
  input: { productId: string; variantId?: string | null; quantity: number },
): Promise<{ success: boolean; message?: string }> {
  const parsed = addToCartSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const { productId, variantId, quantity } = parsed.data
  const identity = await resolveIdentity()

  if (!identity.userId && !identity.guestSessionId) {
    return { success: false, message: "Unable to identify cart owner" }
  }

  try {
    const variant = variantId
      ? (await db.select().from(productVariant).where(eq(productVariant.id, variantId)).limit(1))[0]
      : null

    if (variantId && !variant) {
      return { success: false, message: "Variant not found" }
    }

    if (variant) {
      const [existingCartItem] = await db
        .select({ quantity: cartItem.quantity })
        .from(cartItem)
        .innerJoin(cart, eq(cartItem.cartId, cart.id))
        .where(
          and(
            eq(cartItem.productId, productId),
            eq(cartItem.variantId, variantId!),
            identity.userId
              ? eq(cart.userId, identity.userId)
              : identity.guestSessionId
                ? eq(cart.guestSessionId, identity.guestSessionId)
                : sql`false`,
          ),
        )
        .limit(1)

      const currentQty = existingCartItem?.quantity ?? 0
      if (currentQty + quantity > variant.stockQuantity) {
        return {
          success: false,
          message: `Only ${variant.stockQuantity} available in stock`,
        }
      }
    }

    const cartRow = await getOrCreateCart(identity)

    if (identity.guestSessionId) {
      await setGuestCookie(identity.guestSessionId)
    }

    const [existingItem] = await db
      .select()
      .from(cartItem)
      .where(
        and(
          eq(cartItem.cartId, cartRow.id),
          eq(cartItem.productId, productId),
          variantId ? eq(cartItem.variantId, variantId) : sql`${cartItem.variantId} IS NULL`,
        ),
      )
      .limit(1)

    if (existingItem) {
      await db
        .update(cartItem)
        .set({ quantity: existingItem.quantity + quantity })
        .where(eq(cartItem.id, existingItem.id))
    } else {
      await db.insert(cartItem).values({
        id: crypto.randomUUID(),
        cartId: cartRow.id,
        productId,
        variantId: variantId ?? null,
        quantity,
      })
    }

    if (identity.userId) {
      revalidateTag(`cart-${identity.userId}`, "max")
    }
    revalidateTag("cart", "max")

    return { success: true }
  } catch (error) {
    return { success: false, message: String(error) }
  }
}

export async function updateCartItemQuantity(
  input: { cartItemId: string; quantity: number },
): Promise<{ success: boolean; message?: string }> {
  const parsed = updateCartItemQuantitySchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const { cartItemId, quantity } = parsed.data
  const identity = await resolveIdentity()

  if (!identity.userId && !identity.guestSessionId) {
    return { success: false, message: "Unable to identify cart owner" }
  }

  const isOwner = await verifyCartItemOwnership(cartItemId, identity)
  if (!isOwner) {
    return { success: false, message: "Cart item not found" }
  }

  if (quantity <= 0) {
    await db.delete(cartItem).where(eq(cartItem.id, cartItemId))
  } else {
    await db.update(cartItem).set({ quantity }).where(eq(cartItem.id, cartItemId))
  }

  if (identity.userId) {
    revalidateTag(`cart-${identity.userId}`, "max")
  }
  revalidateTag("cart", "max")

  return { success: true }
}

export async function removeCartItem(
  input: { cartItemId: string },
): Promise<{ success: boolean; message?: string }> {
  const parsed = removeCartItemSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const { cartItemId } = parsed.data
  const identity = await resolveIdentity()

  if (!identity.userId && !identity.guestSessionId) {
    return { success: false, message: "Unable to identify cart owner" }
  }

  const isOwner = await verifyCartItemOwnership(cartItemId, identity)
  if (!isOwner) {
    return { success: false, message: "Cart item not found" }
  }

  await db.delete(cartItem).where(eq(cartItem.id, cartItemId))

  if (identity.userId) {
    revalidateTag(`cart-${identity.userId}`, "max")
  }
  revalidateTag("cart", "max")

  return { success: true }
}

export async function clearCart(): Promise<{ success: boolean; message?: string }> {
  const identity = await resolveIdentity()
  if (!identity.userId && !identity.guestSessionId) {
    return { success: false, message: "Unable to identify cart owner" }
  }

  const existing = await getOrCreateCart(identity)
  await db.delete(cartItem).where(eq(cartItem.cartId, existing.id))

  if (identity.userId) {
    revalidateTag(`cart-${identity.userId}`, "max")
  }
  revalidateTag("cart", "max")

  return { success: true }
}

export async function mergeGuestCart(): Promise<{ success: boolean; message?: string }> {
  const identity = await resolveIdentity()
  if (!identity.userId) {
    return { success: false, message: "Not authenticated" }
  }

  const guestSessionId = await getGuestSessionId()
  if (!guestSessionId) {
    return { success: false, message: "No guest session to merge" }
  }

  try {
    await mergeGuestCartIntoUser(identity.userId, guestSessionId)

    const cookieStore = await cookies()
    cookieStore.delete(GUEST_CART_COOKIE)

    revalidateTag(`cart-${identity.userId}`, "max")
    revalidateTag("cart", "max")

    return { success: true }
  } catch (error) {
    return { success: false, message: String(error) }
  }
}
