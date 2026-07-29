import { sql } from "drizzle-orm"

import { db } from "@/db"
import { rateLimitEntry } from "@/db/schema"

const DEFAULT_MAX_ATTEMPTS = 5
const DEFAULT_WINDOW_MS = 15 * 60 * 1000

export async function checkRateLimitDb(
  key: string,
  maxAttempts: number = DEFAULT_MAX_ATTEMPTS,
  windowMs: number = DEFAULT_WINDOW_MS,
): Promise<boolean> {
  const now = new Date()
  const resetAt = new Date(Date.now() + windowMs)
  const nowTs = now.toISOString().slice(0, 23)
  const resetAtTs = resetAt.toISOString().slice(0, 23)

  let row: { count: number } | undefined
  try {
    ;[row] = await db
      .insert(rateLimitEntry)
      .values({ key, count: 1, resetAt })
      .onConflictDoUpdate({
        target: rateLimitEntry.key,
        set: {
          count: sql`CASE WHEN rate_limit_entry.reset_at <= ${nowTs}::timestamp THEN 1 ELSE rate_limit_entry.count + 1 END`,
          resetAt:
            sql`CASE WHEN rate_limit_entry.reset_at <= ${nowTs}::timestamp THEN ${resetAtTs}::timestamp ELSE rate_limit_entry.reset_at END`,
        },
      })
      .returning({ count: rateLimitEntry.count })
  } catch {
    // Fail closed: if we can't record the attempt, block rather than allow a bypass.
    return false
  }

  if (!row) return false

  return row.count <= maxAttempts
}

export async function cleanupExpiredRateLimits(): Promise<number> {
  const nowTs = new Date().toISOString().slice(0, 23)
  const result = await db
    .delete(rateLimitEntry)
    .where(sql`${rateLimitEntry.resetAt} <= ${nowTs}::timestamp`)

  return result.rowCount ?? 0
}
