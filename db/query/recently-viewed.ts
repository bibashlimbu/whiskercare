import { desc, eq } from "drizzle-orm"

import { db } from "@/db"
import { recentlyViewed } from "@/db/schema"
import { getProductsByIds, type ProductRow } from "@/db/query/products"

export async function getRecentlyViewed(userId: string, limit = 10): Promise<ProductRow[]> {
  const rows = await db
    .select({ productId: recentlyViewed.productId })
    .from(recentlyViewed)
    .where(eq(recentlyViewed.userId, userId))
    .orderBy(desc(recentlyViewed.viewedAt))
    .limit(limit)

  if (rows.length === 0) return []

  return getProductsByIds(rows.map((r) => r.productId))
}
