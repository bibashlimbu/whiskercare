import { eq } from "drizzle-orm"

import { db } from "@/db"
import { booking } from "@/db/schema"
import { sendEmail } from "@/lib/email"
import {
  claimBookingReminder,
  getBookingsNeedingReminder,
} from "@/db/query/bookings"

function buildDateFromParts(
  year: number,
  month: number,
  day: number,
  hours: number,
  minutes: number,
): Date {
  return new Date(year, month, day, hours, minutes, 0, 0)
}

function formatSlot(date: Date): string {
  return date.toLocaleString([], {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export async function sendUpcomingAppointmentReminders(): Promise<{
  sent: number
  failed: number
  skipped: number
}> {
  let sent = 0
  let failed = 0
  let skipped = 0

  const now = new Date()
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  )
  const rangeStart = buildDateFromParts(
    tomorrow.getFullYear(),
    tomorrow.getMonth(),
    tomorrow.getDate(),
    0,
    0,
  )
  const rangeEnd = buildDateFromParts(
    tomorrow.getFullYear(),
    tomorrow.getMonth(),
    tomorrow.getDate(),
    23,
    59,
  )

  const rows = await getBookingsNeedingReminder(rangeStart, rangeEnd)

  const isDev = process.env.NODE_ENV === "development"
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
  if (!appUrl && !isDev) {
    throw new Error(
      "NEXT_PUBLIC_APP_URL must be set in production to send reminder emails",
    )
  }
  const baseUrl = appUrl || "http://localhost:3000"

  for (const row of rows) {
    const contactEmail = row.guestEmail ?? row.userEmail
    if (!contactEmail) {
      console.warn(
        `[reminder] Skipping booking ${row.id}: no contact email available.`,
      )
      skipped++
      continue
    }

    // Atomically claim this booking so concurrent jobs don't both send.
    const claimedId = await claimBookingReminder(rangeStart, rangeEnd, row.id)
    if (!claimedId) continue

    try {
      const manageUrl = `${baseUrl}/bookings/manage/${row.manageToken}`

      const text = [
        `Hi ${row.providerName}'s client,`,
        "",
        `This is a friendly reminder about your upcoming appointment.`,
        "",
        `Service: ${row.serviceName}`,
        `Provider: ${row.providerName}`,
        `When: ${formatSlot(row.startsAt)} – ${row.endsAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
        "",
        `Need to reschedule or cancel?`,
        `Manage your booking: ${manageUrl}`,
        "",
        "Thank you for choosing WhiskerCare Hub!",
        "WhiskerCare Team",
      ].join("\n")

      await sendEmail({
        to: contactEmail,
        subject: "WhiskerCare Appointment Reminder",
        text,
      })

      await db
        .update(booking)
        .set({ reminderSentAt: new Date() })
        .where(eq(booking.id, claimedId))

      sent++
    } catch (err) {
      // Release the claim so the reminder can be retried on the next run.
      await db
        .update(booking)
        .set({ reminderSentAt: null })
        .where(eq(booking.id, claimedId))
      console.error(
        `[reminder] Failed for booking ${row.id}:`,
        err instanceof Error ? err.message : String(err),
      )
      failed++
    }
  }

  return { sent, failed, skipped }
}
