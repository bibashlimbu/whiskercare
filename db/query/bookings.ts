import { randomUUID } from "crypto"
import { and, asc, desc, eq, gt, gte, isNull, lte, or, sql } from "drizzle-orm"

import { db } from "@/db"
import {
  booking,
  bookingSlot,
  service,
  provider,
  paymentTransaction,
  user,
  reminderEmailRun,
} from "@/db/schema"
import {
  type BookingSlotRow,
  expireAbandonedHolds,
  MIN_BOOKING_LEAD_MINUTES,
} from "@/db/query/services"

export type AdminBookingRow = {
  id: string
  slotId: string
  serviceId: string
  providerId: string
  userId: string | null
  guestName: string | null
  guestEmail: string | null
  guestPhone: string | null
  petName: string
  notes: string | null
  status: "pending_payment" | "confirmed" | "cancelled" | "completed"
  transactionRef: string | null
  refundStatus: "not_applicable" | "pending_manual" | "processed" | "failed"
  createdAt: Date
  updatedAt: Date
  serviceName: string
  servicePrice: string
  paymentMode: "upfront" | "pay_later" | "both"
  providerName: string
  startsAt: Date
  endsAt: Date
  paymentStatus: string | null
  paymentAmount: string | null
  customerName: string
  customerEmail: string | null
  customerType: "guest" | "account"
  paymentModeChoice: "upfront" | "pay_later" | null
  confirmationCode: string
}

export async function getBookingsForAdmin({
  providerId,
  status,
  dateFrom,
  dateTo,
  page = 1,
  pageSize = 10,
}: {
  providerId?: string
  status?: string
  dateFrom?: string
  dateTo?: string
  page?: number
  pageSize?: number
} = {}) {
  const conditions = []

  if (providerId) {
    conditions.push(eq(booking.providerId, providerId))
  }
  if (status) {
    conditions.push(eq(booking.status, status as AdminBookingRow["status"]))
  }
  if (dateFrom) {
    const from = new Date(dateFrom + "T00:00:00")
    conditions.push(gte(bookingSlot.startsAt, from))
  }
  if (dateTo) {
    const to = new Date(dateTo + "T23:59:59.999")
    conditions.push(lte(bookingSlot.startsAt, to))
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined

  const countRows = await db
    .select({ count: sql<number>`count(distinct ${booking.id})` })
    .from(booking)
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .where(where)

  const total = Number(countRows[0]?.count ?? 0)
  const totalPages = Math.ceil(total / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const offset = (safePage - 1) * pageSize

  const rows = await db
    .select({
      booking: booking,
      serviceName: service.name,
      servicePrice: service.price,
      paymentMode: service.paymentMode,
      providerName: provider.name,
      slotStartsAt: bookingSlot.startsAt,
      slotEndsAt: bookingSlot.endsAt,
      paymentStatus: paymentTransaction.status,
      paymentAmount: paymentTransaction.amount,
      userName: user.name,
      userEmail: user.email,
      confirmationCode: booking.confirmationCode,
    })
    .from(booking)
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .leftJoin(paymentTransaction, eq(paymentTransaction.bookingId, booking.id))
    .leftJoin(user, eq(booking.userId, user.id))
    .where(where)
    .orderBy(desc(booking.createdAt))
    .limit(pageSize)
    .offset(offset)

  return {
    bookings: rows.map((r) => ({
      id: r.booking.id,
      slotId: r.booking.slotId,
      serviceId: r.booking.serviceId,
      providerId: r.booking.providerId,
      userId: r.booking.userId,
      guestName: r.booking.guestName,
      guestEmail: r.booking.guestEmail,
      guestPhone: r.booking.guestPhone,
      petName: r.booking.petName,
      notes: r.booking.notes,
      status: r.booking.status,
      paymentModeChoice: r.booking.paymentModeChoice,
      transactionRef: r.booking.transactionRef,
      refundStatus: r.booking.refundStatus,
      confirmationCode: r.booking.confirmationCode,
      createdAt: r.booking.createdAt,
      updatedAt: r.booking.updatedAt,
      serviceName: r.serviceName,
      servicePrice: r.servicePrice,
      paymentMode: r.paymentMode as AdminBookingRow["paymentMode"],
      providerName: r.providerName,
      startsAt: r.slotStartsAt,
      endsAt: r.slotEndsAt,
      paymentStatus: r.paymentStatus,
      paymentAmount: r.paymentAmount,
      customerName: r.booking.guestName ?? r.userName ?? "—",
      customerEmail: r.booking.guestEmail ?? r.userEmail,
      customerType: r.booking.userId ? ("account" as const) : ("guest" as const),
    })) satisfies AdminBookingRow[],
    total,
    totalPages,
    page: safePage,
    pageSize,
  }
}

export async function getBookingDetail(bookingId: string) {
  const [row] = await db
    .select({
      booking: booking,
      serviceName: service.name,
      servicePrice: service.price,
      paymentMode: service.paymentMode,
      providerName: provider.name,
      slotStartsAt: bookingSlot.startsAt,
      slotEndsAt: bookingSlot.endsAt,
      paymentStatus: paymentTransaction.status,
      paymentAmount: paymentTransaction.amount,
      paymentTransactionRef: paymentTransaction.transactionRef,
      userName: user.name,
      userEmail: user.email,
      confirmationCode: booking.confirmationCode,
    })
    .from(booking)
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .leftJoin(paymentTransaction, eq(paymentTransaction.bookingId, booking.id))
    .leftJoin(user, eq(booking.userId, user.id))
    .where(eq(booking.id, bookingId))
    .limit(1)

  if (!row) return null

  return {
    id: row.booking.id,
    slotId: row.booking.slotId,
    serviceId: row.booking.serviceId,
    providerId: row.booking.providerId,
    userId: row.booking.userId,
    guestName: row.booking.guestName,
    guestEmail: row.booking.guestEmail,
    guestPhone: row.booking.guestPhone,
    petName: row.booking.petName,
    notes: row.booking.notes,
    status: row.booking.status,
    paymentModeChoice: row.booking.paymentModeChoice,
    transactionRef: row.booking.transactionRef,
    refundStatus: row.booking.refundStatus,
    confirmationCode: row.booking.confirmationCode,
    createdAt: row.booking.createdAt,
    updatedAt: row.booking.updatedAt,
    serviceName: row.serviceName,
    servicePrice: row.servicePrice,
    paymentMode: row.paymentMode as AdminBookingRow["paymentMode"],
    providerName: row.providerName,
    startsAt: row.slotStartsAt,
    endsAt: row.slotEndsAt,
    paymentStatus: row.paymentStatus,
    paymentAmount: row.paymentAmount,
    paymentTransactionRef: row.paymentTransactionRef,
    customerName: row.booking.guestName ?? row.userName ?? "—",
    customerEmail: row.booking.guestEmail ?? row.userEmail,
    customerType: row.booking.userId
      ? ("account" as const)
      : ("guest" as const),
  } satisfies AdminBookingRow & { paymentTransactionRef: string | null }
}

export type ManageBookingRow = {
  id: string
  slotId: string
  serviceId: string
  providerId: string
  petName: string
  notes: string | null
  paymentModeChoice: "upfront" | "pay_later" | null
  status: "pending_payment" | "confirmed" | "cancelled" | "completed"
  refundStatus: "not_applicable" | "pending_manual" | "processed" | "failed"
  manageToken: string
  confirmationCode: string
  serviceName: string
  servicePrice: string
  providerName: string
  startsAt: Date
  endsAt: Date
  paymentStatus: string | null
}

export async function getBookingByManageToken(
  token: string,
): Promise<ManageBookingRow | null> {
  const [row] = await db
    .select({
      booking: booking,
      serviceName: service.name,
      servicePrice: service.price,
      providerName: provider.name,
      slotStartsAt: bookingSlot.startsAt,
      slotEndsAt: bookingSlot.endsAt,
      paymentStatus: paymentTransaction.status,
    })
    .from(booking)
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .leftJoin(paymentTransaction, eq(paymentTransaction.bookingId, booking.id))
    .where(eq(booking.manageToken, token))
    .limit(1)

  if (!row) return null

  return {
    id: row.booking.id,
    slotId: row.booking.slotId,
    serviceId: row.booking.serviceId,
    providerId: row.booking.providerId,
    petName: row.booking.petName,
    notes: row.booking.notes,
    status: row.booking.status,
    paymentModeChoice: row.booking.paymentModeChoice,
    refundStatus: row.booking.refundStatus,
    manageToken: row.booking.manageToken,
    confirmationCode: row.booking.confirmationCode,
    serviceName: row.serviceName,
    servicePrice: row.servicePrice,
    providerName: row.providerName,
    startsAt: row.slotStartsAt,
    endsAt: row.slotEndsAt,
    paymentStatus: row.paymentStatus,
  }
}

export async function findBookingByEmailAndCode(
  email: string,
  code: string,
): Promise<{ manageToken: string } | null> {
  const normalizedEmail = email.toLowerCase().trim()
  const normalizedCode = code.toUpperCase().trim()

  const [row] = await db
    .select({ manageToken: booking.manageToken })
    .from(booking)
    .leftJoin(user, eq(booking.userId, user.id))
    .where(
      and(
        eq(booking.confirmationCode, normalizedCode),
        or(
          eq(booking.guestEmail, normalizedEmail),
          eq(user.email, normalizedEmail),
        ),
      ),
    )
    .limit(1)

  return row ? { manageToken: row.manageToken } : null
}

export async function getReschedulableSlots(
  bookingId: string,
): Promise<BookingSlotRow[]> {
  await expireAbandonedHolds()

  const [current] = await db
    .select({ slotId: booking.slotId, providerId: booking.providerId })
    .from(booking)
    .where(eq(booking.id, bookingId))
    .limit(1)

  if (!current) return []

  const earliestBookable = new Date(
    Date.now() + MIN_BOOKING_LEAD_MINUTES * 60 * 1000,
  )

  const rows = await db
    .select()
    .from(bookingSlot)
    .where(
      and(
        eq(bookingSlot.providerId, current.providerId),
        eq(bookingSlot.isBlocked, false),
        eq(bookingSlot.isBooked, false),
        gt(bookingSlot.startsAt, earliestBookable),
      ),
    )
    .orderBy(asc(bookingSlot.startsAt))

  return rows.map(
    (s) =>
      ({
        id: s.id,
        providerId: s.providerId,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        isBlocked: s.isBlocked,
        isBooked: s.isBooked,
      }) satisfies BookingSlotRow,
  )
}

const REMINDER_CLAIM_SENTINEL = new Date(0)

/**
 * Atomically claims one booking for reminder sending by stamping a sentinel
 * `reminderSentAt` only when it is still null. Returns the booking id that
 * was claimed (or undefined if another concurrent job already took it).
 */
export async function claimBookingReminder(
  rangeStart: Date,
  rangeEnd: Date,
  id: string,
): Promise<string | undefined> {
  const [claimed] = await db
    .update(booking)
    .set({ reminderSentAt: REMINDER_CLAIM_SENTINEL })
    .where(
      and(
        eq(booking.id, id),
        eq(booking.status, "confirmed"),
        gte(bookingSlot.startsAt, rangeStart),
        lte(bookingSlot.startsAt, rangeEnd),
        isNull(booking.reminderSentAt),
      ),
    )
    .returning({ id: booking.id })
  return claimed?.id
}

export async function getBookingsNeedingReminder(
  rangeStart: Date,
  rangeEnd: Date,
) {
  return db
    .select({
      id: booking.id,
      guestEmail: booking.guestEmail,
      userId: booking.userId,
      userEmail: user.email,
      manageToken: booking.manageToken,
      serviceName: service.name,
      providerName: provider.name,
      startsAt: bookingSlot.startsAt,
      endsAt: bookingSlot.endsAt,
    })
    .from(booking)
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .leftJoin(user, eq(booking.userId, user.id))
    .where(
      and(
        eq(booking.status, "confirmed"),
        gte(bookingSlot.startsAt, rangeStart),
        lte(bookingSlot.startsAt, rangeEnd),
        isNull(booking.reminderSentAt),
      ),
    )
}

export type ReminderEmailRunRow = {
  id: string
  ranAt: Date
  successCount: number
  failureCount: number
  details: unknown
}

export async function recordReminderEmailRun(input: {
  successCount: number
  failureCount: number
  details: unknown
}): Promise<ReminderEmailRunRow> {
  const [row] = await db
    .insert(reminderEmailRun)
    .values({
      id: randomUUID(),
      successCount: input.successCount,
      failureCount: input.failureCount,
      details: input.details ?? null,
    })
    .returning()
  return row
}

export async function getLatestReminderEmailRun(): Promise<ReminderEmailRunRow | null> {
  const [row] = await db
    .select({
      id: reminderEmailRun.id,
      ranAt: reminderEmailRun.ranAt,
      successCount: reminderEmailRun.successCount,
      failureCount: reminderEmailRun.failureCount,
      details: reminderEmailRun.details,
    })
    .from(reminderEmailRun)
    .orderBy(desc(reminderEmailRun.ranAt))
    .limit(1)

  return row ?? null
}

export async function getBookingBySlotId(
  slotId: string,
): Promise<AdminBookingRow | null> {
  const [row] = await db
    .select({
      id: booking.id,
      slotId: booking.slotId,
      serviceId: booking.serviceId,
      providerId: booking.providerId,
      userId: booking.userId,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      guestPhone: booking.guestPhone,
      petName: booking.petName,
      notes: booking.notes,
      status: booking.status,
      transactionRef: booking.transactionRef,
      refundStatus: booking.refundStatus,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      serviceName: service.name,
      servicePrice: service.price,
      paymentMode: service.paymentMode,
      providerName: provider.name,
      startsAt: bookingSlot.startsAt,
      endsAt: bookingSlot.endsAt,
      paymentStatus: sql<string | null>`(
        SELECT "status" FROM ${paymentTransaction}
        WHERE ${paymentTransaction.bookingId} = ${booking.id}
        LIMIT 1
      )`,
      paymentAmount: sql<string | null>`(
        SELECT "amount" FROM ${paymentTransaction}
        WHERE ${paymentTransaction.bookingId} = ${booking.id}
        LIMIT 1
      )`,
      customerName: sql<string>`COALESCE(${user.name}, ${booking.guestName}, 'Guest')`,
      customerEmail: sql<string | null>`COALESCE(${user.email}, ${booking.guestEmail})`,
      customerType: sql<"guest" | "account">`CASE WHEN ${booking.userId} IS NOT NULL THEN 'account' ELSE 'guest' END`,
      paymentModeChoice: booking.paymentModeChoice,
      confirmationCode: booking.confirmationCode,
    })
    .from(booking)
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .leftJoin(user, eq(booking.userId, user.id))
    .where(eq(booking.slotId, slotId))
    .limit(1)

  if (!row) return null
  return {
    ...row,
    guestName: row.guestName,
    guestEmail: row.guestEmail,
    guestPhone: row.guestPhone,
    status: row.status as
      | "pending_payment"
      | "confirmed"
      | "cancelled"
      | "completed",
    refundStatus: row.refundStatus as
      | "not_applicable"
      | "pending_manual"
      | "processed"
      | "failed",
    paymentMode: row.paymentMode as "upfront" | "pay_later" | "both",
    paymentModeChoice: row.paymentModeChoice as
      | "upfront"
      | "pay_later"
      | null,
  }
}
