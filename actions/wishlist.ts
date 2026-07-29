"use server"

import { and, eq, inArray, isNull } from "drizzle-orm"
import { revalidatePath, revalidateTag } from "next/cache"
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

function variantCondition(productId: string, variantId: string | null) {
  if (variantId !== null) {
    return and(
      eq(wishlistItem.productId, productId),
      eq(wishlistItem.variantId, variantId),
    )
  }
  return and(
    eq(wishlistItem.productId, productId),
    isNull(wishlistItem.variantId),
  )
}

export async function toggleWishlistItem(productId: string, variantId?: string | null) {
  const user = await requireUser()
  const targetVariant = variantId ?? null

  // Check if this exact (user, product, variant) entry exists
  const existing = await db
    .select({ id: wishlistItem.id })
    .from(wishlistItem)
    .where(
      and(
        eq(wishlistItem.userId, user.id),
        variantCondition(productId, targetVariant),
      ),
    )
    .limit(1)

  if (existing.length > 0) {
    // Exact entry exists → remove from wishlist
    await db.delete(wishlistItem).where(eq(wishlistItem.id, existing[0].id))
  } else {
    // Entry doesn't exist → add new entry
    await db.insert(wishlistItem).values({
      id: crypto.randomUUID(),
      userId: user.id,
      productId,
      variantId: targetVariant,
    })
  }

  revalidateTag(`wishlist-${user.id}`, "max")
  revalidatePath("/user/wishlist")
}

export async function removeFromWishlist(productId: string, variantId?: string | null) {
  const user = await requireUser()

  if (variantId !== undefined) {
    // Remove specific variant entry
    await db
      .delete(wishlistItem)
      .where(
        and(
          eq(wishlistItem.userId, user.id),
          variantCondition(productId, variantId),
        ),
      )
  } else {
    // Remove all entries for this product
    await db
      .delete(wishlistItem)
      .where(and(eq(wishlistItem.userId, user.id), eq(wishlistItem.productId, productId)))
  }

  revalidateTag(`wishlist-${user.id}`, "max")
  revalidatePath("/user/wishlist")
}

export async function removeFromWishlistById(id: string) {
  const user = await requireUser()

  await db
    .delete(wishlistItem)
    .where(and(eq(wishlistItem.id, id), eq(wishlistItem.userId, user.id)))

  revalidateTag(`wishlist-${user.id}`, "max")
  revalidatePath("/user/wishlist")
}

export async function syncGuestWishlistWithDb(guestIds: string[]) {
  const user = await requireUser()

  if (guestIds.length > 0) {
    const existing = await db
      .select({ productId: wishlistItem.productId })
      .from(wishlistItem)
      .where(and(eq(wishlistItem.userId, user.id), inArray(wishlistItem.productId, guestIds)))

    const existingSet = new Set(existing.map((e) => e.productId))
    const newEntries = guestIds.filter((pid) => !existingSet.has(pid))

    if (newEntries.length > 0) {
      await db.insert(wishlistItem).values(
        newEntries.map((productId) => ({
          id: crypto.randomUUID(),
          userId: user.id,
          productId,
        })),
      )
    }
  }

  revalidateTag(`wishlist-${user.id}`, "max")
  revalidatePath("/user/wishlist")
}

export async function getMyWishlistEntries(): Promise<Record<string, (string | null)[]>> {
  const user = await requireUser()

  const rows = await db
    .select({ productId: wishlistItem.productId, variantId: wishlistItem.variantId })
    .from(wishlistItem)
    .where(eq(wishlistItem.userId, user.id))

  const entries: Record<string, (string | null)[]> = {}
  for (const row of rows) {
    if (!entries[row.productId]) {
      entries[row.productId] = []
    }
    entries[row.productId].push(row.variantId)
  }
  return entries
}
