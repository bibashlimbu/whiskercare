"use server"

import { randomUUID } from "crypto"
import { and, eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import {
  service,
  provider,
  providerService,
  availabilityTemplate,
  availabilityOverride,
  providerBlackout,
  booking,
} from "@/db/schema"
import { auth } from "@/lib/auth"
import {
  generateSlotsForProvider,
  generateSlotsForAllProviders,
  applyBlackoutToSlots,
  unblockSlotsForBlackout,
  reconcileSlotsForProvider as reconcileSlotsCore,
} from "@/lib/services/generate-slots"
import {
  serviceSchema,
  serviceUpdateSchema,
  providerSchema,
  providerUpdateSchema,
  availabilityTemplateSchema,
  availabilityTemplateUpdateSchema,
  availabilityOverrideSchema,
  availabilityOverrideUpdateSchema,
  blackoutSchema,
  parseTimeToMinutes,
  formatZodError,
} from "@/validation"

export type ServiceInput = {
  name: string
  description?: string | null
  durationMinutes: number
  price: number
  deliveryMode?: "in_person" | "video" | "phone"
  paymentMode?: "upfront" | "pay_later" | "both"
  isActive?: boolean
}

export type ProviderInput = {
  name: string
  bio?: string | null
  photoUrl?: string | null
  isActive?: boolean
}

export type AvailabilityTemplateInput = {
  providerId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  slotDurationMinutes: number
  validFrom?: string | null
  validUntil?: string | null
  isActive?: boolean
}

export type AvailabilityOverrideInput = {
  providerId: string
  date: string
  startTime: string
  endTime: string
  slotDurationMinutes: number
  isActive?: boolean
  note?: string | null
}

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

// --- Service CRUD ---

export async function createService(input: ServiceInput) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = serviceSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  try {
    const [created] = await db
      .insert(service)
      .values({
        id: randomUUID(),
        name: input.name,
        description: input.description ?? null,
        durationMinutes: input.durationMinutes,
        price: String(input.price),
        deliveryMode: input.deliveryMode ?? "in_person",
        paymentMode: input.paymentMode ?? "pay_later",
        isActive: input.isActive ?? true,
      })
      .returning()

    revalidatePath("/admin/services")
    return { success: true as const, service: created }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to create service",
    }
  }
}

export async function updateService(id: string, input: Partial<ServiceInput>) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = serviceUpdateSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  try {
    const set: Record<string, unknown> = {}
    if (input.name !== undefined) set.name = input.name
    if (input.description !== undefined) set.description = input.description
    if (input.durationMinutes !== undefined) set.durationMinutes = input.durationMinutes
    if (input.price !== undefined) set.price = String(input.price)
    if (input.deliveryMode !== undefined) set.deliveryMode = input.deliveryMode
    if (input.paymentMode !== undefined) set.paymentMode = input.paymentMode
    if (input.isActive !== undefined) set.isActive = input.isActive

    if (Object.keys(set).length === 0) {
      return { success: false as const, message: "No fields to update" }
    }

    const [updated] = await db
      .update(service)
      .set(set)
      .where(eq(service.id, id))
      .returning()

    if (!updated) {
      return { success: false as const, message: "Service not found" }
    }

    revalidatePath("/admin/services")
    return { success: true as const, service: updated }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to update service",
    }
  }
}

export async function deleteService(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(booking)
      .where(eq(booking.serviceId, id))

    if (Number(count) > 0) {
      return {
        success: false as const,
        message: `Cannot delete this service — ${count} booking(s) reference it. Cancel or reassign those bookings first.`,
      }
    }

    const [deleted] = await db
      .delete(service)
      .where(eq(service.id, id))
      .returning()

    if (!deleted) {
      return { success: false as const, message: "Service not found" }
    }

    revalidatePath("/admin/services")
    return { success: true as const }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to delete service",
    }
  }
}

// --- Provider CRUD ---

export async function createProvider(input: ProviderInput) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = providerSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  try {
    const [created] = await db
      .insert(provider)
      .values({
        id: randomUUID(),
        name: input.name,
        bio: input.bio ?? null,
        photoUrl: input.photoUrl ?? null,
        isActive: input.isActive ?? true,
      })
      .returning()

    revalidatePath("/admin/providers")
    return { success: true as const, provider: created }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to create provider",
    }
  }
}

export async function updateProvider(
  id: string,
  input: Partial<ProviderInput>,
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = providerUpdateSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  try {
    const set: Record<string, unknown> = {}
    if (input.name !== undefined) set.name = input.name
    if (input.bio !== undefined) set.bio = input.bio
    if (input.photoUrl !== undefined) set.photoUrl = input.photoUrl
    if (input.isActive !== undefined) set.isActive = input.isActive

    if (Object.keys(set).length === 0) {
      return { success: false as const, message: "No fields to update" }
    }

    const [updated] = await db
      .update(provider)
      .set(set)
      .where(eq(provider.id, id))
      .returning()

    if (!updated) {
      return { success: false as const, message: "Provider not found" }
    }

    revalidatePath("/admin/providers")
    return { success: true as const, provider: updated }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to update provider",
    }
  }
}

export async function deleteProvider(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(booking)
      .where(eq(booking.providerId, id))

    if (Number(count) > 0) {
      return {
        success: false as const,
        message: `Cannot delete this provider — ${count} booking(s) reference it. Cancel or reassign those bookings first.`,
      }
    }

    const [deleted] = await db
      .delete(provider)
      .where(eq(provider.id, id))
      .returning()

    if (!deleted) {
      return { success: false as const, message: "Provider not found" }
    }

    revalidatePath("/admin/providers")
    return { success: true as const }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to delete provider",
    }
  }
}

// --- Provider-Service Assignment ---

export async function assignServiceToProvider(
  providerId: string,
  serviceId: string,
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const existing = await db
    .select({ id: providerService.id })
    .from(providerService)
    .where(
      and(
        eq(providerService.providerId, providerId),
        eq(providerService.serviceId, serviceId),
      ),
    )
    .limit(1)

  if (existing.length > 0) {
    return { success: true as const, message: "Already assigned" }
  }

  try {
    await db.insert(providerService).values({
      id: randomUUID(),
      providerId,
      serviceId,
    })

    revalidatePath("/admin/services")
    revalidatePath("/admin/providers")
    return { success: true as const }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to assign service to provider",
    }
  }
}

export async function unassignServiceFromProvider(
  providerId: string,
  serviceId: string,
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [deleted] = await db
      .delete(providerService)
      .where(
        and(
          eq(providerService.providerId, providerId),
          eq(providerService.serviceId, serviceId),
        ),
      )
      .returning()

    if (!deleted) {
      return { success: false as const, message: "Assignment not found" }
    }

    revalidatePath("/admin/services")
    revalidatePath("/admin/providers")
    return { success: true as const }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to unassign service from provider",
    }
  }
}

// --- Availability Template CRUD ---

function timeRangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  const aS = parseTimeToMinutes(aStart)
  const aE = parseTimeToMinutes(aEnd)
  const bS = parseTimeToMinutes(bStart)
  const bE = parseTimeToMinutes(bEnd)
  if (aS === null || aE === null || bS === null || bE === null) return false
  return aS < bE && bS < aE
}

async function checkOverlap(
  providerId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
  excludeId?: string,
): Promise<string | null> {
  const existing = await db
    .select()
    .from(availabilityTemplate)
    .where(
      and(
        eq(availabilityTemplate.providerId, providerId),
        eq(availabilityTemplate.dayOfWeek, dayOfWeek),
        eq(availabilityTemplate.isActive, true),
      ),
    )

  for (const t of existing) {
    if (excludeId && t.id === excludeId) continue
    if (timeRangesOverlap(startTime, endTime, t.startTime, t.endTime)) {
      return `Overlaps with existing template ${t.startTime}–${t.endTime}`
    }
  }

  return null
}

export async function createAvailabilityTemplate(
  input: AvailabilityTemplateInput,
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = availabilityTemplateSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const overlap = await checkOverlap(
    input.providerId,
    input.dayOfWeek,
    input.startTime,
    input.endTime,
  )
  if (overlap) {
    return { success: false as const, message: overlap }
  }

  try {
    const [created] = await db
      .insert(availabilityTemplate)
      .values({
        id: randomUUID(),
        providerId: input.providerId,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        slotDurationMinutes: input.slotDurationMinutes,
        validFrom: input.validFrom ?? null,
        validUntil: input.validUntil ?? null,
        isActive: input.isActive ?? true,
      })
      .returning()

    revalidatePath("/admin/providers")
    return { success: true as const, template: created }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to create availability template",
    }
  }
}

export async function updateAvailabilityTemplate(
  id: string,
  input: Partial<AvailabilityTemplateInput>,
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = availabilityTemplateUpdateSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const [existing] = await db
    .select()
    .from(availabilityTemplate)
    .where(eq(availabilityTemplate.id, id))
    .limit(1)

  if (!existing) {
    return { success: false as const, message: "Template not found" }
  }

  const merged = {
    providerId: input.providerId ?? existing.providerId,
    dayOfWeek: input.dayOfWeek ?? existing.dayOfWeek,
    startTime: input.startTime ?? existing.startTime,
    endTime: input.endTime ?? existing.endTime,
    slotDurationMinutes:
      input.slotDurationMinutes ?? existing.slotDurationMinutes,
  }

  const overlap = await checkOverlap(
    merged.providerId,
    merged.dayOfWeek,
    merged.startTime,
    merged.endTime,
    id,
  )
  if (overlap) {
    return { success: false as const, message: overlap }
  }

  try {
    const set: Record<string, unknown> = {}
    if (input.dayOfWeek !== undefined) set.dayOfWeek = input.dayOfWeek
    if (input.startTime !== undefined) set.startTime = input.startTime
    if (input.endTime !== undefined) set.endTime = input.endTime
    if (input.slotDurationMinutes !== undefined)
      set.slotDurationMinutes = input.slotDurationMinutes
    if (input.validFrom !== undefined) set.validFrom = input.validFrom ?? null
    if (input.validUntil !== undefined) set.validUntil = input.validUntil ?? null
    if (input.isActive !== undefined) set.isActive = input.isActive

    if (Object.keys(set).length === 0) {
      return { success: false as const, message: "No fields to update" }
    }

    const [updated] = await db
      .update(availabilityTemplate)
      .set(set)
      .where(eq(availabilityTemplate.id, id))
      .returning()

    if (!updated) {
      return { success: false as const, message: "Template not found" }
    }

    revalidatePath("/admin/providers")
    return { success: true as const, template: updated }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to update availability template",
    }
  }
}

export async function deleteAvailabilityTemplate(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [deleted] = await db
      .delete(availabilityTemplate)
      .where(eq(availabilityTemplate.id, id))
      .returning()

    if (!deleted) {
      return { success: false as const, message: "Template not found" }
    }

    revalidatePath("/admin/providers")
    return { success: true as const }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to delete availability template",
    }
  }
}

// --- Availability Override CRUD ---

async function checkOverrideOverlap(
  providerId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeId?: string,
): Promise<string | null> {
  const existing = await db
    .select()
    .from(availabilityOverride)
    .where(
      and(
        eq(availabilityOverride.providerId, providerId),
        eq(availabilityOverride.date, date),
        eq(availabilityOverride.isActive, true),
      ),
    )

  for (const o of existing) {
    if (excludeId && o.id === excludeId) continue
    if (timeRangesOverlap(startTime, endTime, o.startTime, o.endTime)) {
      return `Overlaps with existing override ${o.startTime}–${o.endTime} on ${o.date}`
    }
  }

  return null
}

export async function createAvailabilityOverride(
  input: AvailabilityOverrideInput,
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = availabilityOverrideSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const overlap = await checkOverrideOverlap(
    input.providerId,
    input.date,
    input.startTime,
    input.endTime,
  )
  if (overlap) {
    return { success: false as const, message: overlap }
  }

  try {
    const [created] = await db
      .insert(availabilityOverride)
      .values({
        id: randomUUID(),
        providerId: input.providerId,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        slotDurationMinutes: input.slotDurationMinutes,
        isActive: input.isActive ?? true,
        note: input.note ?? null,
      })
      .returning()

    revalidatePath("/admin/providers")
    return { success: true as const, override: created }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to create availability override",
    }
  }
}

export async function updateAvailabilityOverride(
  id: string,
  input: Partial<AvailabilityOverrideInput>,
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = availabilityOverrideUpdateSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const [existing] = await db
    .select()
    .from(availabilityOverride)
    .where(eq(availabilityOverride.id, id))
    .limit(1)

  if (!existing) {
    return { success: false as const, message: "Override not found" }
  }

  const merged = {
    providerId: input.providerId ?? existing.providerId,
    date: input.date ?? existing.date,
    startTime: input.startTime ?? existing.startTime,
    endTime: input.endTime ?? existing.endTime,
  }

  const overlap = await checkOverrideOverlap(
    merged.providerId,
    merged.date,
    merged.startTime,
    merged.endTime,
    id,
  )
  if (overlap) {
    return { success: false as const, message: overlap }
  }

  try {
    const set: Record<string, unknown> = {}
    if (input.date !== undefined) set.date = input.date
    if (input.startTime !== undefined) set.startTime = input.startTime
    if (input.endTime !== undefined) set.endTime = input.endTime
    if (input.slotDurationMinutes !== undefined)
      set.slotDurationMinutes = input.slotDurationMinutes
    if (input.isActive !== undefined) set.isActive = input.isActive
    if (input.note !== undefined) set.note = input.note ?? null

    if (Object.keys(set).length === 0) {
      return { success: false as const, message: "No fields to update" }
    }

    const [updated] = await db
      .update(availabilityOverride)
      .set(set)
      .where(eq(availabilityOverride.id, id))
      .returning()

    if (!updated) {
      return { success: false as const, message: "Override not found" }
    }

    revalidatePath("/admin/providers")
    return { success: true as const, override: updated }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to update availability override",
    }
  }
}

export async function deleteAvailabilityOverride(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [deleted] = await db
      .delete(availabilityOverride)
      .where(eq(availabilityOverride.id, id))
      .returning()

    if (!deleted) {
      return { success: false as const, message: "Override not found" }
    }

    revalidatePath("/admin/providers")
    return { success: true as const }
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof Error
        ? error.message
        : "Failed to delete availability override",
    }
  }
}

// --- Slot Generation ---

export async function triggerSlotGeneration(
  providerId?: string,
): Promise<
  | { success: true; results: { providerId: string; generatedCount: number }[] }
  | { success: false; message: string }
> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const resultsMap = providerId
      ? { [providerId]: await generateSlotsForProvider(providerId) }
      : await generateSlotsForAllProviders()

    revalidatePath("/admin/providers")
    return {
      success: true,
      results: Object.entries(resultsMap).map(([id, r]) => ({
        providerId: id,
        generatedCount: "error" in r ? 0 : r.generatedCount,
      })),
    }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to generate slots",
    }
  }
}

export async function reconcileSlotsForProviderAction(
  providerId: string,
): Promise<
  | {
      success: true
      removed: number
      added: number
      staleBookedSlots: Array<{
        bookingId: string
        slotId: string
        startsAt: Date
        endsAt: Date
        customerName: string
      }>
    }
  | { success: false; message: string }
> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const result = await reconcileSlotsCore(providerId)
    revalidatePath("/admin/providers")
    return { success: true, ...result }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to reconcile slots",
    }
  }
}

// --- Provider Blackout ---

export async function createProviderBlackout(input: {
  providerId: string
  startDate: string
  endDate: string
  reason?: string | null
}) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = blackoutSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  try {
    const [created] = await db
      .insert(providerBlackout)
      .values({
        id: randomUUID(),
        providerId: input.providerId,
        startDate: input.startDate,
        endDate: input.endDate,
        reason: input.reason ?? null,
      })
      .returning()

    const effect = await applyBlackoutToSlots(
      input.providerId,
      input.startDate,
      input.endDate,
    )

    revalidatePath("/admin/providers")
    return {
      success: true as const,
      blackout: created,
      affectedSlots: effect.affectedSlots,
    }
  } catch (error) {
    return {
      success: false as const,
      message:
        error instanceof Error ? error.message : "Failed to create blackout",
    }
  }
}

export async function deleteProviderBlackout(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [existing] = await db
      .select()
      .from(providerBlackout)
      .where(eq(providerBlackout.id, id))
      .limit(1)

    if (!existing) {
      return { success: false as const, message: "Blackout not found" }
    }

    await db
      .delete(providerBlackout)
      .where(eq(providerBlackout.id, id))

    const unblocked = await unblockSlotsForBlackout(
      existing.providerId,
      existing.startDate,
      existing.endDate,
    )

    revalidatePath("/admin/providers")
    return { success: true as const, unblockedSlots: unblocked }
  } catch (error) {
    return {
      success: false as const,
      message:
        error instanceof Error ? error.message : "Failed to delete blackout",
    }
  }
}
