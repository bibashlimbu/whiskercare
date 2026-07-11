"use server"

import { and, eq } from "drizzle-orm"
import { revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { wishlistItem } from "@/db/schema"
import { auth } from "@/lib/auth"

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    throw new Error("Unauthorized")
  }
  return session.user
}

export async function toggleWishlistItem(productId: string) {
  const user = await requireUser()

  // Atomic toggle: delete first, insert only if nothing was deleted.
  // ON CONFLICT DO NOTHING prevents unique violations from concurrent calls.
  const deleted = await db
    .delete(wishlistItem)
    .where(and(eq(wishlistItem.userId, user.id), eq(wishlistItem.productId, productId)))
    .returning({ id: wishlistItem.id })

  if (deleted.length === 0) {
    await db.insert(wishlistItem).values({
      id: crypto.randomUUID(),
      userId: user.id,
      productId,
    }).onConflictDoNothing({ target: [wishlistItem.userId, wishlistItem.productId] })
  }

  revalidateTag(`wishlist-${user.id}`, "max")
}

export async function removeFromWishlist(productId: string) {
  const user = await requireUser()

  await db
    .delete(wishlistItem)
    .where(and(eq(wishlistItem.userId, user.id), eq(wishlistItem.productId, productId)))

  revalidateTag(`wishlist-${user.id}`, "max")
}

export async function removeFromWishlistById(id: string) {
  const user = await requireUser()

  await db
    .delete(wishlistItem)
    .where(and(eq(wishlistItem.id, id), eq(wishlistItem.userId, user.id)))

  revalidateTag(`wishlist-${user.id}`, "max")
}

export async function syncGuestWishlistWithDb(guestIds: string[]) {
  const user = await requireUser()

  if (guestIds.length > 0) {
    await db.insert(wishlistItem).values(
      guestIds.map((productId) => ({
        id: crypto.randomUUID(),
        userId: user.id,
        productId,
      })),
    ).onConflictDoNothing({ target: [wishlistItem.userId, wishlistItem.productId] })
  }

  revalidateTag(`wishlist-${user.id}`, "max")
}

export async function getMyWishlistProductIds() {
  const user = await requireUser()

  const rows = await db
    .select({ productId: wishlistItem.productId })
    .from(wishlistItem)
    .where(eq(wishlistItem.userId, user.id))

  return rows.map((r) => r.productId)
}
