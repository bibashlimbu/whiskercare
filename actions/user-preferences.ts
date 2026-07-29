"use server"

import { headers } from "next/headers"

import { db } from "@/db"
import { userPreferences } from "@/db/schema"
import { auth } from "@/lib/auth"
import { formatZodError, updatePreferencesSchema } from "@/validation"

async function requireUserId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) {
    throw new Error("You must be signed in")
  }
  return session.user.id
}

export async function updateUserPreferences(input: { promotionalEmailsOptIn: boolean }) {
  const parsed = updatePreferencesSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const { promotionalEmailsOptIn } = parsed.data

  try {
    const userId = await requireUserId()
    await db
      .insert(userPreferences)
      .values({ userId, promotionalEmailsOptIn, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: { promotionalEmailsOptIn, updatedAt: new Date() },
      })

    return { success: true }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to update preferences"
    return { success: false, message }
  }
}
