"use server"

import { and, eq, inArray, isNull } from "drizzle-orm"
import { revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { cart, cartItem, product, productImage, productVariant } from "@/db/schema"
import { auth } from "@/lib/auth"
import type { GuestCartItem } from "@/lib/cart"

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    throw new Error("Unauthorized")
  }
  return session.user
}

export async function syncGuestCartWithDb(guestItems: GuestCartItem[]) {
  const user = await requireUser()

  const [existingCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.userId, user.id))
    .limit(1)

  let cartId: string

  if (!existingCart) {
    cartId = crypto.randomUUID()
    await db.insert(cart).values({ id: cartId, userId: user.id })
  } else {
    // Replace existing DB items with guest items to prevent doubling
    // when guest cart was saved from a previous logout
    await db.delete(cartItem).where(eq(cartItem.cartId, existingCart.id))
    cartId = existingCart.id
  }

  if (guestItems.length > 0) {
    await db.insert(cartItem).values(
      guestItems.map((item) => ({
        id: crypto.randomUUID(),
        cartId,
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    )
  }

  revalidateTag(`cart-${user.id}`, "max")
}

export type DbCartItem = {
  id: string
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
}

export async function getDbCart(): Promise<DbCartItem[]> {
  const user = await requireUser()

  const [existingCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.userId, user.id))
    .limit(1)

  if (!existingCart) return []

  const items = await db
    .select({
      id: cartItem.id,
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
    .where(eq(cartItem.cartId, existingCart.id))
    .innerJoin(product, eq(cartItem.productId, product.id))
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .leftJoin(productVariant, eq(cartItem.variantId, productVariant.id))

  return items.map((item) => ({
    id: item.id,
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    productName: item.productName,
    productSlug: item.productSlug,
    productImage: item.productImage,
    variantName: item.variantName ?? null,
    unitPrice: Number(item.variantPrice ?? 0),
    salePrice: item.variantSalePrice ? Number(item.variantSalePrice) : null,
    stockQuantity: item.variantStockQuantity ?? 0,
  }))
}

export async function addToDbCart(productId: string, variantId: string | null, quantity: number) {
  const user = await requireUser()

  const [existingCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.userId, user.id))
    .limit(1)

  let cartId: string

  if (!existingCart) {
    cartId = crypto.randomUUID()
    await db.insert(cart).values({ id: cartId, userId: user.id })
  } else {
    cartId = existingCart.id
  }

  const [existingItem] = await db
    .select()
    .from(cartItem)
    .where(
      and(
        eq(cartItem.cartId, cartId),
        eq(cartItem.productId, productId),
        variantId ? eq(cartItem.variantId, variantId) : isNull(cartItem.variantId),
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
      cartId,
      productId,
      variantId,
      quantity,
    })
  }

  revalidateTag(`cart-${user.id}`, "max")
}

export async function updateDbCartQuantity(cartItemId: string, quantity: number) {
  const user = await requireUser()

  const [item] = await db
    .select({ id: cartItem.id })
    .from(cartItem)
    .innerJoin(cart, eq(cartItem.cartId, cart.id))
    .where(and(eq(cartItem.id, cartItemId), eq(cart.userId, user.id)))
    .limit(1)

  if (!item) return

  if (quantity <= 0) {
    await db.delete(cartItem).where(eq(cartItem.id, cartItemId))
  } else {
    await db.update(cartItem).set({ quantity }).where(eq(cartItem.id, cartItemId))
  }
  revalidateTag(`cart-${user.id}`, "max")
}

export async function removeFromDbCart(cartItemId: string) {
  const user = await requireUser()

  const [item] = await db
    .select({ id: cartItem.id })
    .from(cartItem)
    .innerJoin(cart, eq(cartItem.cartId, cart.id))
    .where(and(eq(cartItem.id, cartItemId), eq(cart.userId, user.id)))
    .limit(1)

  if (!item) return

  await db.delete(cartItem).where(eq(cartItem.id, cartItemId))
  revalidateTag(`cart-${user.id}`, "max")
}

export async function enrichGuestCartItems(items: GuestCartItem[]): Promise<DbCartItem[]> {
  if (items.length === 0) return []

  const productIds = [...new Set(items.map((i) => i.productId))]
  const variantIds = items.map((i) => i.variantId).filter(Boolean) as string[]

  const products = await db
    .select({
      id: product.id,
      name: product.name,
      slug: product.slug,
      imageUrl: productImage.url,
    })
    .from(product)
    .leftJoin(productImage, and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)))
    .where(inArray(product.id, productIds))

  const productMap = new Map(products.map((p) => [p.id, p]))

  const variants = variantIds.length > 0
    ? await db
        .select()
        .from(productVariant)
        .where(inArray(productVariant.id, variantIds))
    : []

  const variantMap = new Map(variants.map((v) => [v.id, v]))

  return items.map((item) => {
    const prod = productMap.get(item.productId)
    const varInfo = item.variantId ? variantMap.get(item.variantId) : undefined
    return {
      id: item.productId + (item.variantId ?? ""),
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      productName: prod?.name ?? "",
      productSlug: prod?.slug ?? "",
      productImage: prod?.imageUrl ?? null,
      variantName: varInfo?.name ?? null,
      unitPrice: varInfo ? Number(varInfo.price) : 0,
      salePrice: varInfo?.salePrice ? Number(varInfo.salePrice) : null,
      stockQuantity: varInfo?.stockQuantity ?? 0,
    }
  })
}

export async function clearDbCart() {
  const user = await requireUser()
  const [existingCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.userId, user.id))
    .limit(1)
  if (existingCart) {
    await db.delete(cartItem).where(eq(cartItem.cartId, existingCart.id))
  }
  revalidateTag(`cart-${user.id}`, "max")
}
