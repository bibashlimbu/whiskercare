import { db } from "@/db"
import { user, userPreferences } from "@/db/schema"
import { promotionalEmailLog } from "@/db/schema/promotional-email-schema"
import { sendEmail } from "@/lib/email"
import { eq } from "drizzle-orm"

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
}

export type PromotionalSendResult = {
  totalRecipients: number
  successCount: number
  failureCount: number
  logId: string
}

export async function sendPromotionalEmailToOptedInUsers({
  subject,
  body,
  sentByUserId,
}: {
  subject: string
  body: string
  sentByUserId: string | null
}): Promise<PromotionalSendResult> {
  const recipients = await db
    .select({ id: user.id, email: user.email, name: user.name })
    .from(user)
    .innerJoin(userPreferences, eq(userPreferences.userId, user.id))
    .where(eq(userPreferences.promotionalEmailsOptIn, true))

  let successCount = 0
  let failureCount = 0

  const plainText = stripHtml(body)

  for (const recipient of recipients) {
    try {
      await sendEmail({
        to: recipient.email,
        subject,
        text: plainText,
        html: body,
      })
      successCount++
    } catch {
      failureCount++
    }
  }

  const logId = crypto.randomUUID()
  await db.insert(promotionalEmailLog).values({
    id: logId,
    subject,
    body,
    sentByUserId,
    totalRecipients: recipients.length,
    successCount,
    failureCount,
  })

  return { totalRecipients: recipients.length, successCount, failureCount, logId }
}
