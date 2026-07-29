import { randomUUID } from "crypto"
import { and, asc, desc, eq, gt, gte, lt, or, sql } from "drizzle-orm"

import { db } from "@/db"
import {
  service,
  provider,
  providerService,
  availabilityTemplate,
  availabilityOverride,
  bookingSlot,
  providerBlackout,
  booking,
  paymentTransaction,
  slotGenerationRun,
} from "@/db/schema"

export type ServiceRow = {
  id: string
  name: string
  description: string | null
  durationMinutes: number
  price: string
  deliveryMode: "in_person" | "video" | "phone"
  paymentMode: "upfront" | "pay_later" | "both"
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export type ProviderRow = {
  id: string
  name: string
  bio: string | null
  photoUrl: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export type ProviderServiceRow = {
  id: string
  providerId: string
  serviceId: string
}

export type AvailabilityTemplateRow = {
  id: string
  providerId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  slotDurationMinutes: number
  validFrom: string | null
  validUntil: string | null
  isActive: boolean
}

export type AvailabilityOverrideRow = {
  id: string
  providerId: string
  date: string
  startTime: string
  endTime: string
  slotDurationMinutes: number
  isActive: boolean
  note: string | null
}

export type BookingSlotRow = {
  id: string
  providerId: string
  startsAt: Date
  endsAt: Date
  isBlocked: boolean
  isBooked: boolean
  slotDurationMinutes?: number
}

export type ProviderBlackoutRow = {
  id: string
  providerId: string
  startDate: string
  endDate: string
  reason: string | null
}

export type BookingRow = {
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
  createdAt: Date
  updatedAt: Date
}

const HOLD_EXPIRY_MINUTES = 15
export const MIN_BOOKING_LEAD_MINUTES = 30

export async function getServices({
  includeInactive = false,
}: { includeInactive?: boolean } = {}) {
  const where = includeInactive
    ? undefined
    : eq(service.isActive, true)

  const rows = await db
    .select()
    .from(service)
    .where(where)
    .orderBy(asc(service.name))

  return rows.map(
    (row) =>
      ({
        id: row.id,
        name: row.name,
        description: row.description,
        durationMinutes: row.durationMinutes,
        price: row.price,
        deliveryMode: row.deliveryMode as ServiceRow["deliveryMode"],
        paymentMode: row.paymentMode as ServiceRow["paymentMode"],
        isActive: row.isActive,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }) satisfies ServiceRow,
  )
}

export async function getServiceById(id: string) {
  const [row] = await db
    .select()
    .from(service)
    .where(eq(service.id, id))
    .limit(1)

  if (!row) return null

  const assignedProviders = await db
    .select({
      providerId: providerService.providerId,
    })
    .from(providerService)
    .where(eq(providerService.serviceId, id))

  return {
    ...row,
    deliveryMode: row.deliveryMode as ServiceRow["deliveryMode"],
    paymentMode: row.paymentMode as ServiceRow["paymentMode"],
    assignedProviderIds: assignedProviders.map((r) => r.providerId),
  }
}

/** Bulk assignment map (serviceId -> providerIds) in a single query. */
export async function getServiceAssignments(): Promise<Record<string, string[]>> {
  const rows = await db
    .select({
      serviceId: providerService.serviceId,
      providerId: providerService.providerId,
    })
    .from(providerService)

  const map: Record<string, string[]> = {}
  for (const r of rows) {
    ;(map[r.serviceId] ??= []).push(r.providerId)
  }
  return map
}

export async function getProviders({
  includeInactive = false,
}: { includeInactive?: boolean } = {}) {
  const where = includeInactive
    ? undefined
    : eq(provider.isActive, true)

  const rows = await db
    .select()
    .from(provider)
    .where(where)
    .orderBy(asc(provider.name))

  return rows.map(
    (row) =>
      ({
        id: row.id,
        name: row.name,
        bio: row.bio,
        photoUrl: row.photoUrl,
        isActive: row.isActive,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }) satisfies ProviderRow,
  )
}

export async function getProviderById(id: string) {
  const [row] = await db
    .select()
    .from(provider)
    .where(eq(provider.id, id))
    .limit(1)

  if (!row) return null

  const assignedServices = await db
    .select({ serviceId: providerService.serviceId })
    .from(providerService)
    .where(eq(providerService.providerId, id))

  const templates = await db
    .select()
    .from(availabilityTemplate)
    .where(eq(availabilityTemplate.providerId, id))
    .orderBy(
      asc(availabilityTemplate.dayOfWeek),
      asc(availabilityTemplate.startTime),
    )

  return {
    ...row,
    assignedServiceIds: assignedServices.map((r) => r.serviceId),
    templates: templates.map(
      (t) =>
        ({
          id: t.id,
          providerId: t.providerId,
          dayOfWeek: t.dayOfWeek,
          startTime: t.startTime,
          endTime: t.endTime,
          slotDurationMinutes: t.slotDurationMinutes,
          validFrom: t.validFrom,
          validUntil: t.validUntil,
          isActive: t.isActive,
        }) satisfies AvailabilityTemplateRow,
    ),
  }
}

export async function getAvailabilityTemplates(providerId: string) {
  const rows = await db
    .select()
    .from(availabilityTemplate)
    .where(eq(availabilityTemplate.providerId, providerId))
    .orderBy(
      asc(availabilityTemplate.dayOfWeek),
      asc(availabilityTemplate.startTime),
    )

  return rows.map(
    (t) =>
      ({
        id: t.id,
        providerId: t.providerId,
        dayOfWeek: t.dayOfWeek,
        startTime: t.startTime,
        endTime: t.endTime,
        slotDurationMinutes: t.slotDurationMinutes,
        validFrom: t.validFrom,
        validUntil: t.validUntil,
        isActive: t.isActive,
      }) satisfies AvailabilityTemplateRow,
  )
}

export async function getProviderServiceCount(
  providerId: string,
) {
  const [result] = await db
    .select({ count: sql<number>`count(*)` })
    .from(providerService)
    .where(eq(providerService.providerId, providerId))

  return Number(result?.count ?? 0)
}

export async function getOpenSlots(providerId: string) {
  const earliestBookable = new Date(Date.now() + MIN_BOOKING_LEAD_MINUTES * 60 * 1000)
  const rows = await db
    .select()
    .from(bookingSlot)
    .where(
      and(
        eq(bookingSlot.providerId, providerId),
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

export async function getProviderBlackouts(providerId: string) {
  const rows = await db
    .select()
    .from(providerBlackout)
    .where(eq(providerBlackout.providerId, providerId))
    .orderBy(asc(providerBlackout.startDate))

  return rows.map(
    (b) =>
      ({
        id: b.id,
        providerId: b.providerId,
        startDate: b.startDate,
        endDate: b.endDate,
        reason: b.reason,
      }) satisfies ProviderBlackoutRow,
  )
}

export async function getAvailabilityOverrides(providerId: string) {
  const rows = await db
    .select()
    .from(availabilityOverride)
    .where(eq(availabilityOverride.providerId, providerId))
    .orderBy(asc(availabilityOverride.date), asc(availabilityOverride.startTime))

  return rows.map(
    (o) =>
      ({
        id: o.id,
        providerId: o.providerId,
        date: o.date,
        startTime: o.startTime,
        endTime: o.endTime,
        slotDurationMinutes: o.slotDurationMinutes,
        isActive: o.isActive,
        note: o.note,
      }) satisfies AvailabilityOverrideRow,
  )
}

export async function getActiveServicesForBooking() {
  const rows = await db
    .select()
    .from(service)
    .where(eq(service.isActive, true))
    .orderBy(asc(service.name))

  return rows.map(
    (row) =>
      ({
        id: row.id,
        name: row.name,
        description: row.description,
        durationMinutes: row.durationMinutes,
        price: row.price,
        deliveryMode: row.deliveryMode as ServiceRow["deliveryMode"],
        paymentMode: row.paymentMode as ServiceRow["paymentMode"],
        isActive: row.isActive,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }) satisfies ServiceRow,
  )
}

export async function getProvidersForService(serviceId: string) {
  const rows = await db
    .select({
      id: provider.id,
      name: provider.name,
      bio: provider.bio,
      photoUrl: provider.photoUrl,
      isActive: provider.isActive,
    })
    .from(providerService)
    .innerJoin(provider, eq(providerService.providerId, provider.id))
    .where(
      and(
        eq(providerService.serviceId, serviceId),
        eq(provider.isActive, true),
      ),
    )
    .orderBy(asc(provider.name))

  return rows
}

/**
 * Lazy-expiry cleanup: any `pending_payment` booking older than the hold
 * window is treated as abandoned — its slot is released and the booking is
 * cancelled. This is the only mechanism reclaiming abandoned upfront holds
 * (there is no scheduler in this project), so it runs before reading open
 * slots. Wrapped in a transaction so a concurrent claim can't grab the slot
 * between the release and the subsequent select.
 */
export async function expireAbandonedHolds(): Promise<number> {
  const cutoff = new Date(Date.now() - HOLD_EXPIRY_MINUTES * 60 * 1000)

  const expired = await db
    .select({ id: booking.id, slotId: booking.slotId })
    .from(booking)
    .where(
      and(
        eq(booking.status, "pending_payment"),
        lt(booking.createdAt, cutoff),
      ),
    )

  if (expired.length === 0) return 0

  const expiredSlotIds = expired.map((e) => e.slotId)

  await db.transaction(async (tx) => {
    await tx
      .update(bookingSlot)
      .set({ isBooked: false, updatedAt: new Date() })
      .where(or(...expiredSlotIds.map((id) => eq(bookingSlot.id, id))))

    await tx
      .update(booking)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(
        and(
          eq(booking.status, "pending_payment"),
          lt(booking.createdAt, cutoff),
        ),
      )
  })

  return expired.length
}

export async function getOpenSlotsForBooking(
  providerId: string,
  from?: Date,
  to?: Date,
  durationMinutes?: number,
) {
  await expireAbandonedHolds()

  const earliestBookable = new Date(Date.now() + MIN_BOOKING_LEAD_MINUTES * 60 * 1000)
  const conditions = [
    eq(bookingSlot.providerId, providerId),
    eq(bookingSlot.isBlocked, false),
    eq(bookingSlot.isBooked, false),
    gt(bookingSlot.startsAt, earliestBookable),
  ]
  if (from) {
    conditions.push(gte(bookingSlot.startsAt, from))
  }
  if (to) {
    conditions.push(lt(bookingSlot.startsAt, to))
  }

  const rows = await db
    .select()
    .from(bookingSlot)
    .where(and(...conditions))
    .orderBy(asc(bookingSlot.startsAt))

  return rows
    .map(
      (s) =>
        ({
          id: s.id,
          providerId: s.providerId,
          startsAt: s.startsAt,
          endsAt: s.endsAt,
          isBlocked: s.isBlocked,
          isBooked: s.isBooked,
          slotDurationMinutes:
            (s.endsAt.getTime() - s.startsAt.getTime()) / 60000,
        }) satisfies BookingSlotRow,
    )
    .filter(
      (s) =>
        !durationMinutes || durationMinutes <= 0 || s.slotDurationMinutes >= durationMinutes,
    )
}

export async function getBookingConfirmation(bookingId: string) {
  const [row] = await db
    .select({
      booking: booking,
      serviceName: service.name,
      serviceDuration: service.durationMinutes,
      servicePrice: service.price,
    servicePaymentMode: service.paymentMode,
    paymentModeChoice: booking.paymentModeChoice,
    providerName: provider.name,
      slotStartsAt: bookingSlot.startsAt,
      slotEndsAt: bookingSlot.endsAt,
      paymentStatus: paymentTransaction.status,
      paymentGateway: paymentTransaction.gateway,
    })
    .from(booking)
    .innerJoin(service, eq(booking.serviceId, service.id))
    .innerJoin(provider, eq(booking.providerId, provider.id))
    .innerJoin(bookingSlot, eq(booking.slotId, bookingSlot.id))
    .leftJoin(paymentTransaction, eq(paymentTransaction.bookingId, booking.id))
    .where(eq(booking.id, bookingId))
    .limit(1)

  if (!row) return null

  return {
    id: row.booking.id,
    serviceId: row.booking.serviceId,
    providerId: row.booking.providerId,
    slotId: row.booking.slotId,
    userId: row.booking.userId,
    guestName: row.booking.guestName,
    guestEmail: row.booking.guestEmail,
    guestPhone: row.booking.guestPhone,
    petName: row.booking.petName,
    notes: row.booking.notes,
    manageToken: row.booking.manageToken,
    confirmationCode: row.booking.confirmationCode,
    status: row.booking.status,
    transactionRef: row.booking.transactionRef,
    createdAt: row.booking.createdAt,
    serviceName: row.serviceName,
    serviceDuration: row.serviceDuration,
    servicePrice: row.servicePrice,
    servicePaymentMode: row.servicePaymentMode,
    paymentModeChoice: row.paymentModeChoice,
    providerName: row.providerName,
    startsAt: row.slotStartsAt,
    endsAt: row.slotEndsAt,
    paymentStatus: row.paymentStatus,
    paymentGateway: row.paymentGateway,
  }
}

export type SlotGenerationRunRow = {
  id: string
  ranAt: Date
  successCount: number
  failureCount: number
  details: unknown
}

export async function recordSlotGenerationRun(input: {
  successCount: number
  failureCount: number
  details: unknown
}): Promise<SlotGenerationRunRow> {
  const [row] = await db
    .insert(slotGenerationRun)
    .values({
      id: randomUUID(),
      successCount: input.successCount,
      failureCount: input.failureCount,
      details: input.details ?? null,
    })
    .returning()
  return row
}

export async function getLatestSlotGenerationRun(): Promise<SlotGenerationRunRow | null> {
  const [row] = await db
    .select()
    .from(slotGenerationRun)
    .orderBy(desc(slotGenerationRun.ranAt))
    .limit(1)
  if (!row) return null
  return {
    id: row.id,
    ranAt: row.ranAt,
    successCount: row.successCount,
    failureCount: row.failureCount,
    details: row.details,
  }
}

export async function getFutureSlots(
  providerId: string,
  from: Date = new Date(),
  to?: Date,
): Promise<BookingSlotRow[]> {
  const conditions = [
    eq(bookingSlot.providerId, providerId),
    gte(bookingSlot.startsAt, from),
  ]
  if (to) {
    conditions.push(lt(bookingSlot.startsAt, to))
  }

  const rows = await db
    .select()
    .from(bookingSlot)
    .where(and(...conditions))
    .orderBy(asc(bookingSlot.startsAt))

  return rows.map((r) => ({
    id: r.id,
    providerId: r.providerId,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    isBlocked: r.isBlocked,
    isBooked: r.isBooked,
  }))
}

export async function getBookedSlotsForProvider(
  providerId: string,
  from: Date = new Date(),
  to?: Date,
): Promise<BookingSlotRow[]> {
  const conditions = [
    eq(bookingSlot.providerId, providerId),
    eq(bookingSlot.isBooked, true),
    gte(bookingSlot.startsAt, from),
  ]
  if (to) {
    conditions.push(lt(bookingSlot.startsAt, to))
  }

  const rows = await db
    .select()
    .from(bookingSlot)
    .where(and(...conditions))
    .orderBy(asc(bookingSlot.startsAt))

  return rows.map((r) => ({
    id: r.id,
    providerId: r.providerId,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    isBlocked: r.isBlocked,
    isBooked: r.isBooked,
  }))
}
