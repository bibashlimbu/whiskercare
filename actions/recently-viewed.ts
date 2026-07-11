"use server"

import { randomUUID } from "crypto"
import { headers } from "next/headers"

import { db } from "@/db"
import { recentlyViewed } from "@/db/schema"
import { auth } from "@/lib/auth"

export async function recordRecentView(productId: string) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return

  try {
    await db.insert(recentlyViewed).values({
      id: randomUUID(),
      userId: session.user.id,
      productId,
      viewedAt: new Date(),
    }).onConflictDoUpdate({
      target: [recentlyViewed.userId, recentlyViewed.productId],
      set: { viewedAt: new Date() },
    })
  } catch {
    // product deleted mid-request (FK rejects) — silently ignore
  }
}
