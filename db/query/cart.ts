import { and, eq, sql } from "drizzle-orm"

import { db } from "@/db"
import { cart, cartItem, product, productImage, productVariant } from "@/db/schema"
import { auth } from "@/lib/auth"
import { ensureGuestSessionId } from "@/lib/cart-cookie"

export type CartIdentity = {
  userId: string | null
  guestSessionId: string | null
}

export type CartItemRow = typeof cartItem.$inferSelect

export type CartWithItem = {
  id: string
  cartId: string
  productId: string
  variantId: string | null
  quantity: number
  productName: string
  productSlug: string
  productImage: string | null
  variantName: string | null
  unitPrice: number
  salePrice: number | null
  stockQuantity: number
  lineTotal: number
}

export type CartWithItems = {
  cartId: string
  items: CartWithItem[]
  subtotal: number
  itemCount: number
}

export async function resolveIdentity(): Promise<CartIdentity> {
  const { headers } = await import("next/headers")
  const session = await auth.api.getSession({ headers: await headers() })
  const user = session?.user as { id?: string } | undefined
  if (user?.id) {
    return { userId: user.id, guestSessionId: null }
  }
  const guestSessionId = await ensureGuestSessionId()
  return { userId: null, guestSessionId }
}

export async function getCartForIdentity(identity: CartIdentity) {
  if (identity.userId) {
    const [existing] = await db
      .select()
      .from(cart)
      .where(eq(cart.userId, identity.userId))
      .limit(1)
    return existing ?? null
  }
  if (identity.guestSessionId) {
    const [existing] = await db
      .select()
      .from(cart)
      .where(eq(cart.guestSessionId, identity.guestSessionId))
      .limit(1)
    return existing ?? null
  }
  return null
}

export async function getOrCreateCart(identity: CartIdentity) {
  const existing = await getCartForIdentity(identity)
  if (existing) return existing

  const id = crypto.randomUUID()
  if (identity.userId) {
    await db.insert(cart).values({ id, userId: identity.userId })
    return { id, userId: identity.userId, guestSessionId: null, createdAt: new Date(), updatedAt: new Date() }
  }
  if (identity.guestSessionId) {
    await db.insert(cart).values({ id, guestSessionId: identity.guestSessionId })
    return { id, userId: null, guestSessionId: identity.guestSessionId, createdAt: new Date(), updatedAt: new Date() }
  }
  throw new Error("Cannot create cart: no identity provided")
}

export async function getCartWithItems(cartId: string): Promise<CartWithItems> {
  const rows = await db
    .select({
      id: cartItem.id,
      cartId: cartItem.cartId,
      productId: cartItem.productId,
      variantId: cartItem.variantId,
      quantity: cartItem.quantity,
      productName: product.name,
      productSlug: product.slug,
      productImage: productImage.url,
      variantName: productVariant.name,
      variantPrice: productVariant.price,
      variantSalePrice: productVariant.salePrice,
      variantStockQuantity: productVariant.stockQuantity,
    })
    .from(cartItem)
    .where(eq(cartItem.cartId, cartId))
    .innerJoin(product, eq(cartItem.productId, product.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .leftJoin(productVariant, eq(cartItem.variantId, productVariant.id))

  const items: CartWithItem[] = rows.map((row) => {
    const unitPrice = Number(row.variantPrice ?? 0)
    const salePrice = row.variantSalePrice ? Number(row.variantSalePrice) : null
    const effectivePrice = salePrice ?? unitPrice
    return {
      id: row.id,
      cartId: row.cartId,
      productId: row.productId,
      variantId: row.variantId,
      quantity: row.quantity,
      productName: row.productName,
      productSlug: row.productSlug,
      productImage: row.productImage,
      variantName: row.variantName ?? null,
      unitPrice,
      salePrice,
      stockQuantity: row.variantStockQuantity ?? 0,
      lineTotal: effectivePrice * row.quantity,
    }
  })

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return { cartId, items, subtotal, itemCount }
}

export async function getCartItemOwner(cartItemId: string): Promise<{ cartId: string; userId: string | null; guestSessionId: string | null } | null> {
  const [row] = await db
    .select({
      cartId: cartItem.cartId,
      userId: cart.userId,
      guestSessionId: cart.guestSessionId,
    })
    .from(cartItem)
    .innerJoin(cart, eq(cartItem.cartId, cart.id))
    .where(eq(cartItem.id, cartItemId))
    .limit(1)
  return row ?? null
}

export async function mergeGuestCartIntoUser(userId: string, guestSessionId: string): Promise<void> {
  const [guestCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.guestSessionId, guestSessionId))
    .limit(1)

  if (!guestCart) return

  const guestItems = await db
    .select()
    .from(cartItem)
    .where(eq(cartItem.cartId, guestCart.id))

  if (guestItems.length === 0) {
    await db.delete(cart).where(eq(cart.id, guestCart.id))
    return
  }

  const [userCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.userId, userId))
    .limit(1)

  await db.transaction(async (tx) => {
    if (!userCart) {
      await tx
        .update(cart)
        .set({ userId, guestSessionId: null })
        .where(eq(cart.id, guestCart.id))
    } else {
      for (const guestItem of guestItems) {
        const [existingItem] = await tx
          .select()
          .from(cartItem)
          .where(
            and(
              eq(cartItem.cartId, userCart.id),
              eq(cartItem.productId, guestItem.productId),
              guestItem.variantId
                ? eq(cartItem.variantId, guestItem.variantId)
                : sql`${cartItem.variantId} IS NULL`,
            ),
          )
          .limit(1)

        if (existingItem) {
          await tx
            .update(cartItem)
            .set({ quantity: existingItem.quantity + guestItem.quantity })
            .where(eq(cartItem.id, existingItem.id))
        } else {
          await tx
            .update(cartItem)
            .set({ cartId: userCart.id })
            .where(eq(cartItem.id, guestItem.id))
        }
      }
      await tx.delete(cart).where(eq(cart.id, guestCart.id))
    }
  })
}
