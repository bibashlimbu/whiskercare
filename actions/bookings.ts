"use server"

import { randomUUID } from "crypto"
import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/db"
import {
  booking,
  bookingSlot,
  paymentTransaction,
  service,
  provider,
  providerService,
  user,
} from "@/db/schema"
import { auth } from "@/lib/auth"
import { getActivePaymentGateway } from "@/lib/payments/get-gateway"
import { sendEmail } from "@/lib/email"
import { bookingSchema, bookingDetailsSchema, findBookingSchema, formatZodError } from "@/validation"
import { getBookingDetail } from "@/db/query/bookings"
import { getBookingByManageToken, findBookingByEmailAndCode, getReschedulableSlots } from "@/db/query/bookings"
import { generateManageToken, generateConfirmationCode } from "@/lib/services/booking-tokens"
import { checkRateLimitDb } from "@/db/query/rate-limit"
import { MIN_BOOKING_LEAD_MINUTES } from "@/db/query/services"
import { sendUpcomingAppointmentReminders } from "@/lib/services/send-reminders"
import { formatAppointment } from "@/lib/bookings/format-time"

export type InitiateBookingInput = {
  serviceId: string
  providerId: string
  slotId: string
  petName: string
  notes?: string
  guestName?: string
  guestEmail?: string
  guestPhone?: string
  paymentModeChoice?: "upfront" | "pay_later"
  durationMinutes: number
}

export type InitiateBookingResult =
  | { success: true; bookingId: string; redirectUrl?: string; postData?: Record<string, string> }
  | { success: false; message: string; fieldErrors?: Record<string, string[]> }

async function sendBookingConfirmationEmail(bookingId: string) {
  const [row] = await db
    .select({
      guestEmail: booking.guestEmail,
      userEmail: user.email,
      userId: booking.userId,
      petName: booking.petName,
      manageToken: booking.manageToken,
      confirmationCode: booking.confirmationCode,
      serviceName: service.name,
      providerName: provider.name,
      startsAt: bookingSlot.startsAt,
      endsAt: bookingSlot.endsAt,
    })
    .from(booking)
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .leftJoin(user, eq(booking.userId, user.id))
    .where(eq(booking.id, bookingId))
    .limit(1)

  const recipient = row?.guestEmail ?? row?.userEmail
  if (!row || !recipient) return

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const manageUrl = `${appUrl}/bookings/manage/${row.manageToken}`

  const text = [
    `Hi ${row.petName}'s owner,`,
    "",
    `Your booking is confirmed!`,
    "",
    `Service: ${row.serviceName}`,
    `Provider: ${row.providerName}`,
    `When: ${formatAppointment(row.startsAt)} – ${formatAppointment(row.endsAt)}`,
    `Pet: ${row.petName}`,
    "",
    `Booking reference: ${row.confirmationCode}`,
    `Manage your booking: ${manageUrl}`,
    "",
    "Thank you for choosing WhiskerCare Hub!",
    "WhiskerCare Team",
  ].join("\n")

  try {
    await sendEmail({
      to: recipient,
      subject: "WhiskerCare Booking Confirmed",
      text,
    })
  } catch {
    // Email is best-effort; do not fail the booking on email error.
  }
}

export async function initiateBooking(
  input: InitiateBookingInput,
): Promise<InitiateBookingResult> {
  const session = await auth.api.getSession({ headers: await headers() })

  // Gate: validate form fields first (guest-only fields checked when no session).
  if (!session?.user) {
    const detailsResult = bookingDetailsSchema.safeParse({
      name: input.guestName,
      email: input.guestEmail,
      phone: input.guestPhone,
      petName: input.petName,
      notes: input.notes,
    })
    if (!detailsResult.success) {
      const fieldErrors: Record<string, string[]> = {}
      for (const issue of detailsResult.error.issues) {
        const field = String(issue.path[0] ?? "")
        if (!fieldErrors[field]) fieldErrors[field] = []
        fieldErrors[field].push(issue.message)
      }
      return { success: false, message: "Please fix the errors below", fieldErrors }
    }
  }

  // Resolve ownership server-side: prefer the logged-in user, never trust a
  // client-supplied userId when a session exists.
  const effectiveInput = {
    ...input,
    userId: session?.user ? session.user.id : undefined,
    guestName: session?.user ? undefined : input.guestName,
    guestEmail: session?.user ? undefined : input.guestEmail,
    guestPhone: session?.user ? undefined : input.guestPhone,
  }

  const parsed = bookingSchema.safeParse(effectiveInput)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

    const data = parsed.data

    try {
      const bookingId = randomUUID()
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      let isUpfront = false

      const result = await db.transaction(async (tx) => {
      // 1. Validate relationships INSIDE the txn (read-committed view).
      const [serviceRow] = await tx
        .select({
          price: service.price,
          paymentMode: service.paymentMode,
          durationMinutes: service.durationMinutes,
        })
        .from(service)
        .where(eq(service.id, data.serviceId))
        .limit(1)

      if (!serviceRow) {
        throw new Error("SERVICE_NOT_FOUND")
      }

      const [slotRow] = await tx
        .select({
          id: bookingSlot.id,
          providerId: bookingSlot.providerId,
          startsAt: bookingSlot.startsAt,
          endsAt: bookingSlot.endsAt,
        })
        .from(bookingSlot)
        .where(eq(bookingSlot.id, data.slotId))
        .limit(1)

      if (!slotRow) {
        throw new Error("SLOT_NOT_FOUND")
      }

      // Enforce minimum lead time using the authoritative slot start.
      if (
        slotRow.startsAt.getTime() <
        Date.now() + MIN_BOOKING_LEAD_MINUTES * 60 * 1000
      ) {
        throw new Error("SLOT_TOO_SOON")
      }

      // Slot must belong to the requested provider.
      if (slotRow.providerId !== data.providerId) {
        throw new Error("SLOT_PROVIDER_MISMATCH")
      }
      // Service must be offered by the requested provider.
      const [psRow] = await tx
        .select({ id: providerService.id })
        .from(providerService)
        .where(
          and(
            eq(providerService.serviceId, data.serviceId),
            eq(providerService.providerId, data.providerId),
          ),
        )
        .limit(1)
      if (!psRow) {
        throw new Error("SERVICE_PROVIDER_MISMATCH")
      }
      // Slot length must accommodate the service duration (authoritative).
      const slotMinutes =
        (slotRow.endsAt.getTime() - slotRow.startsAt.getTime()) / 60000
      if (slotMinutes < serviceRow.durationMinutes) {
        throw new Error("SLOT_DURATION_TOO_SHORT")
      }

      isUpfront =
        serviceRow.paymentMode === "upfront" ||
        (serviceRow.paymentMode === "both" &&
          input.paymentModeChoice === "upfront")

      // 2. Atomic, conditional slot claim. Fails if already booked/blocked.
      const [claimed] = await tx
        .update(bookingSlot)
        .set({ isBooked: true, updatedAt: new Date() })
        .where(
          and(
            eq(bookingSlot.id, data.slotId),
            eq(bookingSlot.isBooked, false),
            eq(bookingSlot.isBlocked, false),
          ),
        )
        .returning({ id: bookingSlot.id })

      if (!claimed) {
        // Roll back (tx throws) — slot stays available, no orphan booking.
        throw new Error("SLOT_UNAVAILABLE")
      }

      // 2. Insert booking row.
      const manageToken = generateManageToken()
      const confirmationCode = generateConfirmationCode()
      const [created] = await tx
        .insert(booking)
        .values({
          id: bookingId,
          slotId: data.slotId,
          serviceId: data.serviceId,
          providerId: data.providerId,
          userId: data.userId ?? null,
          guestName: data.guestName ?? null,
          guestEmail: data.guestEmail ?? null,
          guestPhone: data.guestPhone ?? null,
          petName: data.petName,
          notes: data.notes ?? null,
          paymentModeChoice: isUpfront ? "upfront" : "pay_later",
          manageToken,
          confirmationCode,
          status: isUpfront ? "pending_payment" : "confirmed",
        })
        .returning({ id: booking.id })

      if (!created) {
        throw new Error("BOOKING_INSERT_FAILED")
      }

      // 3. For upfront: create the payment transaction + initiate gateway.
      if (isUpfront) {
        const gateway = getActivePaymentGateway()
        const initiated = await gateway.initiatePayment({
          bookingId,
          amount: Number(serviceRow.price),
          currency: "NPR",
          customerEmail: data.guestEmail ?? undefined,
          successUrl: `${appUrl}/api/bookings/esewa/callback`,
          failureUrl: `${appUrl}/api/bookings/esewa/callback?result=failure&ref=${bookingId}`,
        })

        await tx.insert(paymentTransaction).values({
          id: randomUUID(),
          gateway: "esewa",
          transactionRef: initiated.transactionRef,
          bookingId,
          status: "initiated",
          amount: String(serviceRow.price),
          currency: "NPR",
          gatewayMetadata: null,
        })

        await tx
          .update(booking)
          .set({ transactionRef: initiated.transactionRef })
          .where(eq(booking.id, bookingId))

        if (initiated.mode !== "redirect") {
          // Should not happen for the eSewa gateway, but guard anyway.
          throw new Error("GATEWAY_REDIRECT_UNAVAILABLE")
        }

        return { redirectUrl: initiated.redirectUrl, postData: initiated.postData }
      }

      return {}
    })

    if (isUpfront && result && "redirectUrl" in result) {
      return {
        success: true,
        bookingId,
        redirectUrl: result.redirectUrl,
        postData: result.postData,
      }
    }

    // pay_later: confirmed immediately.
    await sendBookingConfirmationEmail(bookingId)
    revalidatePath("/consult-vet")
    return { success: true, bookingId }
  } catch (error) {
    if (error instanceof Error) {
      switch (error.message) {
        case "SLOT_UNAVAILABLE":
          return {
            success: false,
            message: "That slot is no longer available. Please pick another.",
          }
        case "SERVICE_NOT_FOUND":
        case "SLOT_NOT_FOUND":
          return { success: false, message: "That booking option is invalid." }
        case "SERVICE_PROVIDER_MISMATCH":
        case "SLOT_PROVIDER_MISMATCH":
          return {
            success: false,
            message: "The selected slot does not match the service or provider.",
          }
        case "SLOT_DURATION_TOO_SHORT":
          return {
            success: false,
            message: "The selected slot is too short for this service.",
          }
        case "SLOT_TOO_SOON":
          return {
            success: false,
            message: `Bookings must be made at least ${MIN_BOOKING_LEAD_MINUTES} minutes in advance. Please pick a later slot.`,
          }
      }
    }
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to create booking",
    }
  }
}

export async function handleEsewaBookingCallback(
  bookingId: string,
  payload: Record<string, unknown>,
): Promise<{ success: boolean; message: string }> {
  try {
    const [existing] = await db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .limit(1)

    if (!existing) {
      return { success: false, message: "Booking not found" }
    }

    // Idempotent: terminal states are not touched by a replayed callback.
    if (existing.status !== "pending_payment") {
      const alreadyConfirmed = existing.status === "confirmed"
      return {
        success: alreadyConfirmed,
        message:
          existing.status === "confirmed"
            ? "Payment already confirmed"
            : "Booking already finalized",
      }
    }

    const gateway = getActivePaymentGateway()
    const verified = await gateway.verifyPayment({ rawPayload: payload })

    // Load the stored payment transaction to verify the callback payload
    // against the authoritative record before mutating anything.
    const [storedTxn] = await db
      .select()
      .from(paymentTransaction)
      .where(eq(paymentTransaction.bookingId, bookingId))
      .limit(1)

    if (verified.success) {
      if (
        !storedTxn ||
        verified.transactionRef !== storedTxn.transactionRef ||
        Number(verified.amount ?? 0) !== Number(storedTxn.amount ?? 0) ||
        String(verified.currency ?? "NPR") !== String(storedTxn.currency ?? "NPR")
      ) {
        return {
          success: false,
          message: "Payment verification mismatch",
        }
      }

      await db.transaction(async (tx) => {
        await tx
          .update(booking)
          .set({ status: "confirmed", updatedAt: new Date() })
          .where(
            and(
              eq(booking.id, bookingId),
              eq(booking.status, "pending_payment"),
            ),
          )
        await tx
          .update(paymentTransaction)
          .set({ status: "success", updatedAt: new Date() })
          .where(eq(paymentTransaction.bookingId, bookingId))
      })
      await sendBookingConfirmationEmail(bookingId)
      revalidatePath("/consult-vet")
      return { success: true, message: "Payment confirmed" }
    }

    // Failure / cancellation: release the slot, cancel the booking.
    await db.transaction(async (tx) => {
      await tx
        .update(bookingSlot)
        .set({ isBooked: false, updatedAt: new Date() })
        .where(eq(bookingSlot.id, existing.slotId))
      await tx
        .update(booking)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(
          and(
            eq(booking.id, bookingId),
            eq(booking.status, "pending_payment"),
          ),
        )
      await tx
        .update(paymentTransaction)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(paymentTransaction.bookingId, bookingId))
    })
    revalidatePath("/consult-vet")
    return { success: false, message: "Payment failed or cancelled" }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Callback failed",
    }
  }
}

// --- Admin Booking Actions ---

const CANCEL_LEAD_MINUTES = 120

const adminBookingIdSchema = z.string().min(1, "Booking ID is required")

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

async function performBookingCancellation(
  bookingId: string,
): Promise<{ success: boolean; message: string }> {
  const detail = await getBookingDetail(bookingId)
  if (!detail) {
    return { success: false, message: "Booking not found" }
  }

  if (detail.status === "cancelled") {
    return { success: false, message: "Booking is already cancelled" }
  }
  if (detail.status === "completed") {
    return {
      success: false,
      message:
        "Cannot cancel a completed booking. Please contact support if needed.",
    }
  }

  const cancelDeadline = new Date(
    detail.startsAt.getTime() - CANCEL_LEAD_MINUTES * 60_000,
  )
  if (new Date() >= cancelDeadline) {
    return {
      success: false,
      message:
        "Cannot cancel less than 2 hours before the appointment. Please contact support.",
    }
  }

  const willRefund = detail.paymentStatus === "success"
  let refundSuccess = false

  try {
    await db.transaction(async (tx) => {
      // Release only the slot this booking currently owns, and only if the
      // booking is still confirmed (serialize against a concurrent
      // reschedule that may have moved the slot). Roll back if no
      // slot row was actually released.
      const [released] = await tx
        .update(bookingSlot)
        .set({ isBooked: false, updatedAt: new Date() })
        .where(
          and(
            eq(bookingSlot.id, detail.slotId),
            eq(bookingSlot.isBooked, true),
          ),
        )
        .returning({ id: bookingSlot.id })

      const [cancelled] = await tx
        .update(booking)
        .set({
          status: "cancelled",
          refundStatus: willRefund ? "pending_manual" : "not_applicable",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(booking.id, bookingId),
            eq(booking.status, "confirmed"),
            eq(booking.slotId, detail.slotId),
          ),
        )
        .returning({ id: booking.id })

      if (!released || !cancelled) {
        throw new Error("CONCURRENT_STATE_CHANGE")
      }
    })

    if (willRefund && detail.transactionRef) {
      try {
        const gateway = getActivePaymentGateway()
        const result = await gateway.refundPayment({
          transactionRef: detail.transactionRef,
          amount: Number(detail.paymentAmount ?? detail.servicePrice),
        })

        if (result.success) {
          refundSuccess = true
          await db
            .update(booking)
            .set({ refundStatus: "processed", updatedAt: new Date() })
            .where(eq(booking.id, bookingId))
        }
      } catch {
        // Best-effort: refund attempt failure does NOT block cancellation.
        // refundStatus stays 'pending_manual'.
      }
    }

    revalidatePath("/admin/bookings")
    revalidatePath("/consult-vet")
    revalidatePath("/bookings")

    if (willRefund) {
      return {
        success: true,
        message: refundSuccess
          ? "Slot released and booking cancelled. Your refund has been processed."
          : "Slot released and booking cancelled. This booking was paid — refund could not be processed automatically and needs to be handled manually.",
      }
    }

    return {
      success: true,
      message: "Booking cancelled. Slot released.",
    }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to cancel booking",
    }
  }
}

async function performBookingReschedule(
  bookingId: string,
  newSlotId: string,
  { enforceLeadTime = true }: { enforceLeadTime?: boolean } = {},
): Promise<{ success: boolean; message: string }> {
  const detail = await getBookingDetail(bookingId)
  if (!detail) {
    return { success: false, message: "Booking not found" }
  }

  if (detail.status !== "confirmed") {
    return {
      success: false,
      message: "Only confirmed bookings can be rescheduled.",
    }
  }

  if (enforceLeadTime) {
    const cancelDeadline = new Date(
      detail.startsAt.getTime() - CANCEL_LEAD_MINUTES * 60_000,
    )
    if (new Date() >= cancelDeadline) {
      return {
        success: false,
        message:
          "Cannot reschedule less than 2 hours before the appointment. Please contact support.",
      }
    }
  }

  const [targetSlot] = await db
    .select()
    .from(bookingSlot)
    .where(eq(bookingSlot.id, newSlotId))
    .limit(1)

  if (!targetSlot) {
    return { success: false, message: "Selected slot not found." }
  }
  if (targetSlot.providerId !== detail.providerId) {
    return {
      success: false,
      message: "Selected slot is for a different provider.",
    }
  }
  if (targetSlot.isBlocked || targetSlot.isBooked) {
    return {
      success: false,
      message: "That slot is no longer available, please pick another.",
    }
  }

  const minLeadTime = new Date(
    Date.now() + MIN_BOOKING_LEAD_MINUTES * 60 * 1000,
  )
  if (targetSlot.startsAt <= minLeadTime) {
    return {
      success: false,
      message: "Selected slot is too soon. Please pick a later slot.",
    }
  }

  try {
    await db.transaction(async (tx) => {
      const [claimed] = await tx
        .update(bookingSlot)
        .set({ isBooked: true, updatedAt: new Date() })
        .where(
          and(
            eq(bookingSlot.id, newSlotId),
            eq(bookingSlot.isBooked, false),
            eq(bookingSlot.isBlocked, false),
          ),
        )
        .returning({ id: bookingSlot.id })

      if (!claimed) {
        throw new Error("SLOT_UNAVAILABLE")
      }

      // Release the slot this booking currently owns, but only if the
      // booking still points at it (serialize against a concurrent
      // cancellation). Roll back if the old slot was not released.
      const [released] = await tx
        .update(bookingSlot)
        .set({ isBooked: false, updatedAt: new Date() })
        .where(
          and(
            eq(bookingSlot.id, detail.slotId),
            eq(bookingSlot.isBooked, true),
          ),
        )
        .returning({ id: bookingSlot.id })

      const [updated] = await tx
        .update(booking)
        .set({ slotId: newSlotId, updatedAt: new Date() })
        .where(
          and(
            eq(booking.id, bookingId),
            eq(booking.status, "confirmed"),
            eq(booking.slotId, detail.slotId),
          ),
        )
        .returning({ id: booking.id })

      if (!released || !updated) {
        throw new Error("CONCURRENT_STATE_CHANGE")
      }
    })

    revalidatePath("/admin/bookings")
    revalidatePath("/consult-vet")
    revalidatePath("/bookings")

    return { success: true, message: "Booking rescheduled successfully." }
  } catch (error) {
    if (error instanceof Error && error.message === "SLOT_UNAVAILABLE") {
      return {
        success: false,
        message:
          "That slot is no longer available, please pick another.",
      }
    }
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to reschedule booking",
    }
  }
}

export async function cancelBooking(
  bookingId: string,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = adminBookingIdSchema.safeParse(bookingId)
  if (!parsed.success) {
    return {
      success: false,
      message: formatZodError(parsed.error),
    }
  }

  return performBookingCancellation(bookingId)
}

export async function cancelBookingByToken(
  token: string,
): Promise<{ success: boolean; message: string }> {
  const booking = await getBookingByManageToken(token)
  if (!booking) {
    return {
      success: false,
      message: "This booking could not be found.",
    }
  }

  const result = await performBookingCancellation(booking.id)

  if (result.success) {
    await sendBookingCancellationEmail(booking.id).catch(() => { })
  }

  return result
}

export async function rescheduleBookingByToken(
  token: string,
  newSlotId: string,
): Promise<{ success: boolean; message: string }> {
  const bookingRow = await getBookingByManageToken(token)
  if (!bookingRow) {
    return {
      success: false,
      message: "This booking could not be found.",
    }
  }

  const result = await performBookingReschedule(bookingRow.id, newSlotId, {
    enforceLeadTime: true,
  })

  if (result.success) {
    await sendBookingRescheduledEmail(bookingRow.id).catch(() => { })
  }

  return result
}

export async function rescheduleBookingByAdmin(
  bookingId: string,
  newSlotId: string,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = adminBookingIdSchema.safeParse(bookingId)
  if (!parsed.success) {
    return {
      success: false,
      message: formatZodError(parsed.error),
    }
  }

  const result = await performBookingReschedule(bookingId, newSlotId, {
    enforceLeadTime: false,
  })

  if (result.success) {
    await sendBookingRescheduledEmail(bookingId).catch(() => { })
  }

  return result
}

export async function getReschedulableSlotsForAdmin(
  bookingId: string,
): Promise<{ id: string; startsAt: string; endsAt: string }[]> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return []

  const slots = await getReschedulableSlots(bookingId)
  return slots.map((s) => ({
    id: s.id,
    startsAt: s.startsAt.toISOString(),
    endsAt: s.endsAt.toISOString(),
  }))
}

export async function markBookingCompleted(
  bookingId: string,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = adminBookingIdSchema.safeParse(bookingId)
  if (!parsed.success) {
    return {
      success: false,
      message: formatZodError(parsed.error),
    }
  }

  const detail = await getBookingDetail(bookingId)
  if (!detail) {
    return { success: false, message: "Booking not found" }
  }

  if (detail.status !== "confirmed") {
    return {
      success: false,
      message: `Cannot mark a ${detail.status} booking as completed. Only confirmed bookings can be completed.`,
    }
  }

  try {
    await db
      .update(booking)
      .set({ status: "completed", updatedAt: new Date() })
      .where(eq(booking.id, bookingId))

    revalidatePath("/admin/bookings")
    return { success: true, message: "Booking marked as completed" }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to mark booking as completed",
    }
  }
}

export async function markRefundResolved(
  bookingId: string,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = adminBookingIdSchema.safeParse(bookingId)
  if (!parsed.success) {
    return {
      success: false,
      message: formatZodError(parsed.error),
    }
  }

  const detail = await getBookingDetail(bookingId)
  if (!detail) {
    return { success: false, message: "Booking not found" }
  }

  if (detail.refundStatus !== "pending_manual") {
    return {
      success: false,
      message:
        "Only bookings with a pending manual refund can be marked as resolved.",
    }
  }

  try {
    await db
      .update(booking)
      .set({ refundStatus: "processed", updatedAt: new Date() })
      .where(eq(booking.id, bookingId))

    revalidatePath("/admin/bookings")
    return { success: true, message: "Refund marked as resolved" }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to mark refund as resolved",
    }
  }
}

export async function deleteBooking(
  bookingId: string,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = adminBookingIdSchema.safeParse(bookingId)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const detail = await getBookingDetail(bookingId)
  if (!detail) {
    return { success: false, message: "Booking not found" }
  }

  if (detail.paymentStatus === "success") {
    return {
      success: false,
      message:
        "Cannot delete a booking with a captured payment. Cancel and refund it first.",
    }
  }

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(bookingSlot)
        .set({ isBooked: false, updatedAt: new Date() })
        .where(eq(bookingSlot.id, detail.slotId))

      await tx.delete(booking).where(eq(booking.id, bookingId))
    })

    revalidatePath("/admin/bookings")
    revalidatePath("/consult-vet")
    return { success: true, message: "Booking deleted and slot released" }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to delete booking",
    }
  }
}

// --- Customer Self-Service ---

async function sendBookingCancellationEmail(bookingId: string) {
  const [row] = await db
    .select({
      guestEmail: booking.guestEmail,
      userEmail: user.email,
      userId: booking.userId,
      petName: booking.petName,
      manageToken: booking.manageToken,
      serviceName: service.name,
      providerName: provider.name,
      startsAt: bookingSlot.startsAt,
      endsAt: bookingSlot.endsAt,
    })
    .from(booking)
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .leftJoin(user, eq(booking.userId, user.id))
    .where(eq(booking.id, bookingId))
    .limit(1)

  const recipient = row?.guestEmail ?? row?.userEmail
  if (!row || !recipient) return

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const manageUrl = `${appUrl}/bookings/manage/${row.manageToken}`

  const text = [
    `Hi ${row.petName}'s owner,`,
    "",
    `Your booking has been cancelled.`,
    "",
    `Service: ${row.serviceName}`,
    `Provider: ${row.providerName}`,
    `When: ${formatAppointment(row.startsAt)} – ${formatAppointment(row.endsAt)}`,
    `Pet: ${row.petName}`,
    "",
    `Manage your booking: ${manageUrl}`,
    "",
    "Thank you for choosing WhiskerCare Hub!",
    "WhiskerCare Team",
  ].join("\n")

  await sendEmail({
    to: recipient,
    subject: "WhiskerCare Booking Cancelled",
    text,
  })
}

async function sendBookingRescheduledEmail(bookingId: string) {
  const [row] = await db
    .select({
      guestEmail: booking.guestEmail,
      userEmail: user.email,
      userId: booking.userId,
      petName: booking.petName,
      manageToken: booking.manageToken,
      confirmationCode: booking.confirmationCode,
      serviceName: service.name,
      providerName: provider.name,
      oldSlotId: booking.slotId,
    })
    .from(booking)
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .leftJoin(user, eq(booking.userId, user.id))
    .where(eq(booking.id, bookingId))
    .limit(1)

  const recipient = row?.guestEmail ?? row?.userEmail
  if (!row || !recipient) return

  const [newSlot] = await db
    .select({ startsAt: bookingSlot.startsAt, endsAt: bookingSlot.endsAt })
    .from(bookingSlot)
    .where(eq(bookingSlot.id, row.oldSlotId))
    .limit(1)

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const manageUrl = `${appUrl}/bookings/manage/${row.manageToken}`

  const text = [
    `Hi ${row.petName}'s owner,`,
    "",
    `Your booking has been rescheduled.`,
    "",
    `Service: ${row.serviceName}`,
    `Provider: ${row.providerName}`,
    `Pet: ${row.petName}`,
    "",
    newSlot
      ? `New time: ${formatAppointment(newSlot.startsAt)} – ${formatAppointment(newSlot.endsAt)}`
      : "",
    "",
    `Booking reference: ${row.confirmationCode}`,
    `Manage your booking: ${manageUrl}`,
    "",
    "Thank you for choosing WhiskerCare Hub!",
    "WhiskerCare Team",
  ].join("\n")

  await sendEmail({
    to: recipient,
    subject: "WhiskerCare Booking Rescheduled",
    text,
  })
}

export async function findBookingByConfirmation(
  email: string,
  code: string,
): Promise<{
  success: boolean
  message: string
  token?: string
  reason?: "rate_limited"
}> {
  const parsed = findBookingSchema.safeParse({ email, code })
  if (!parsed.success) {
    return {
      success: false,
      message: "Please enter a valid email and reference code.",
    }
  }

  const { email: normalizedEmail, code: normalizedCode } = parsed.data

  const h = await headers()
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"

  const rateLimitKeyEmail = `find:email:${normalizedEmail}`
  const rateLimitKeyIp = `find:ip:${ip}`

  const [emailAllowed, ipAllowed] = await Promise.all([
    checkRateLimitDb(rateLimitKeyEmail, 5, 60 * 1000),
    checkRateLimitDb(rateLimitKeyIp, 5, 60 * 1000),
  ])

  if (!emailAllowed || !ipAllowed) {
    return {
      success: false,
      message: "Too many attempts. Please wait a few minutes and try again.",
      reason: "rate_limited",
    }
  }

  const result = await findBookingByEmailAndCode(normalizedEmail, normalizedCode)

  if (!result) {
    return {
      success: false,
      message: "No booking found matching those details.",
    }
  }

  return {
    success: true,
    message: "Booking found",
    token: result.manageToken,
  }
}

export async function triggerReminderEmails(): Promise<{
  success: boolean
  message: string
  sent?: number
  failed?: number
  skipped?: number
}> {
  await requireAdmin()
  const result = await sendUpcomingAppointmentReminders()
  revalidatePath("/admin/providers")
  return { success: true, message: "Reminder emails processed.", ...result }
}
