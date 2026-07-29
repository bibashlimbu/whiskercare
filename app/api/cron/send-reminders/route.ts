import { sendUpcomingAppointmentReminders } from "@/lib/services/send-reminders"
import { recordReminderEmailRun } from "@/db/query/bookings"

/**
 * Scheduled endpoint for automated appointment reminder emails.
 * Fires daily via GitHub Actions (see .github/workflows/reminder-emails.yml).
 *
 * Queries all confirmed bookings whose start time falls tomorrow
 * (server-local date range) and have not yet received a reminder.
 * Each booking is processed individually so partial failures don't block
 * others, and reminderSentAt is written immediately on success.
 *
 * Protected by CRON_SECRET (Bearer token).
 * For local testing: add CRON_SECRET to your .env and call with
 *   curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/send-reminders
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  const result = await sendUpcomingAppointmentReminders()

  try {
    await recordReminderEmailRun({
      successCount: result.sent,
      failureCount: result.failed,
      details: result,
    })
  } catch (e) {
    console.error("[reminder] Failed to record run:", e)
  }

  if (result.failed > 0) {
    console.error(
      `[reminder] ${result.failed} booking(s) failed during scheduled run`,
      result,
    )
  }

  return Response.json({ success: result.failed === 0, ...result })
}
