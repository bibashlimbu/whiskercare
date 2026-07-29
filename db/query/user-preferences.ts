import { eq } from "drizzle-orm"

import { db } from "@/db"
import { userPreferences, account } from "@/db/schema"

const DEFAULTS = {
  promotionalEmailsOptIn: false,
} as const

export type UserPreferences = {
  promotionalEmailsOptIn: boolean
}

export async function getUserPreferences(userId: string): Promise<UserPreferences> {
  const rows = await db
    .select({
      promotionalEmailsOptIn: userPreferences.promotionalEmailsOptIn,
    })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1)

  if (rows.length > 0) {
    return rows[0]
  }

  return { ...DEFAULTS }
}

export async function hasCredentialAccount(userId: string): Promise<boolean> {
  const rows = await db
    .select({ providerId: account.providerId })
    .from(account)
    .where(eq(account.userId, userId))
  return rows.some((a) => a.providerId === "credential")
}
