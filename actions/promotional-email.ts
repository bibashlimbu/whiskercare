"use server"

import { eq, desc, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { user, userPreferences } from "@/db/schema"
import { promotionalEmailLog } from "@/db/schema/promotional-email-schema"
import { auth } from "@/lib/auth"
import { sendPromotionalEmailToOptedInUsers } from "@/lib/email/promotional"

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

export async function getOptedInRecipientCount() {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return { success: false, count: 0 }

  const [result] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(userPreferences)
    .where(eq(userPreferences.promotionalEmailsOptIn, true))

  return { success: true, count: result?.count ?? 0 }
}

export async function sendPromotionalEmail(input: { subject: string; body: string }) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const { subject, body } = input
  if (!subject?.trim()) return { success: false as const, message: "Subject is required" }
  if (!body?.trim()) return { success: false as const, message: "Body is required" }

  const session = await auth.api.getSession({ headers: await headers() })

  const result = await sendPromotionalEmailToOptedInUsers({
    subject: subject.trim(),
    body: body.trim(),
    sentByUserId: session?.user.id ?? null,
  })

  revalidatePath("/admin/marketing")
  return { success: true as const, ...result }
}

export type SendHistoryEntry = {
  id: string
  subject: string
  totalRecipients: number
  successCount: number
  failureCount: number
  sentAt: Date
  sentByName: string | null
}

export async function getSendHistory() {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return { success: false, data: [] as SendHistoryEntry[] }

  const logs = await db
    .select({
      id: promotionalEmailLog.id,
      subject: promotionalEmailLog.subject,
      totalRecipients: promotionalEmailLog.totalRecipients,
      successCount: promotionalEmailLog.successCount,
      failureCount: promotionalEmailLog.failureCount,
      sentAt: promotionalEmailLog.sentAt,
      sentByName: user.name,
    })
    .from(promotionalEmailLog)
    .leftJoin(user, eq(user.id, promotionalEmailLog.sentByUserId))
    .orderBy(desc(promotionalEmailLog.sentAt))

  return { success: true, data: logs }
}
