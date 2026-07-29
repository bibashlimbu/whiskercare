import { randomUUID } from "crypto"
import { and, eq, gte, inArray, lte } from "drizzle-orm"

import { db } from "@/db"
import {
  availabilityTemplate,
  availabilityOverride,
  booking,
  bookingSlot,
  providerBlackout,
  user,
} from "@/db/schema"
import { parseTimeToMinutes } from "@/validation"

const DAYS_AHEAD = 30

function buildDateFromParts(
  year: number,
  month: number,
  day: number,
  hours: number,
  minutes: number,
): Date {
  return new Date(year, month, day, hours, minutes, 0, 0)
}

function pad2(n: number): string {
  return String(n).padStart(2, "0")
}

function inRange(
  from: string | null,
  until: string | null,
  candidate: string,
): boolean {
  if (from && candidate < from) return false
  if (until && candidate > until) return false
  return true
}

export type TemplateForSlots = {
  dayOfWeek: number
  startTime: string
  endTime: string
  slotDurationMinutes: number
  validFrom: string | null
  validUntil: string | null
}

export type OverrideForSlots = {
  date: string
  startTime: string
  endTime: string
  slotDurationMinutes: number
}

export type ExpectedSlot = {
  startsAt: Date
  endsAt: Date
  isBlocked: boolean
}

export type BlackoutRange = { start: number; end: number }

export function computeExpectedSlots(
  templates: TemplateForSlots[],
  overrides: OverrideForSlots[],
  blackoutRanges: BlackoutRange[],
  today: Date,
  daysAhead: number,
): ExpectedSlot[] {
  const templateByDay = new Map<number, TemplateForSlots[]>()
  for (const t of templates) {
    const list = templateByDay.get(t.dayOfWeek) ?? []
    list.push(t)
    templateByDay.set(t.dayOfWeek, list)
  }

  const overrideByDate = new Map<string, OverrideForSlots[]>()
  for (const o of overrides) {
    const list = overrideByDate.get(o.date) ?? []
    list.push(o)
    overrideByDate.set(o.date, list)
  }

  const expected: ExpectedSlot[] = []

  for (let dayOffset = 0; dayOffset < daysAhead; dayOffset++) {
    const dayDate = new Date(today)
    dayDate.setDate(dayDate.getDate() + dayOffset)
    const dayOfWeek = dayDate.getDay()

    const y = dayDate.getFullYear()
    const m = dayDate.getMonth()
    const d = dayDate.getDate()
    const dayStr = `${y}-${pad2(m + 1)}-${pad2(d)}`

    const generators: Array<{
      startTime: string
      endTime: string
      slotDurationMinutes: number
    }> = []

    for (const tmpl of templateByDay.get(dayOfWeek) ?? []) {
      if (!inRange(tmpl.validFrom, tmpl.validUntil, dayStr)) continue
      generators.push(tmpl)
    }

    for (const o of overrideByDate.get(dayStr) ?? []) {
      generators.push(o)
    }

    for (const gen of generators) {
      const startMin = parseTimeToMinutes(gen.startTime)
      const endMin = parseTimeToMinutes(gen.endTime)
      if (startMin === null || endMin === null) continue

      const slotDur = gen.slotDurationMinutes

      for (
        let slotStartMin = startMin;
        slotStartMin + slotDur <= endMin;
        slotStartMin += slotDur
      ) {
        const startH = Math.floor(slotStartMin / 60)
        const startM = slotStartMin % 60
        const endH = Math.floor((slotStartMin + slotDur) / 60)
        const endM = (slotStartMin + slotDur) % 60

        const startsAt = buildDateFromParts(y, m, d, startH, startM)
        const endsAt = buildDateFromParts(y, m, d, endH, endM)

        const isBlocked = blackoutRanges.some(
          (br) =>
            startsAt.getTime() >= br.start && startsAt.getTime() <= br.end,
        )

        expected.push({ startsAt, endsAt, isBlocked })
      }
    }
  }

  return expected
}

export type SlotGenerationResult = {
  providerId: string
  generatedCount: number
  skippedPastCount: number
}

export async function generateSlotsForProvider(
  providerId: string,
  daysAhead: number = DAYS_AHEAD,
): Promise<SlotGenerationResult> {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const activeTemplates = await db
    .select()
    .from(availabilityTemplate)
    .where(
      and(
        eq(availabilityTemplate.providerId, providerId),
        eq(availabilityTemplate.isActive, true),
      ),
    )

  if (activeTemplates.length === 0) {
    return { providerId, generatedCount: 0, skippedPastCount: 0 }
  }

  const activeOverrides = await db
    .select()
    .from(availabilityOverride)
    .where(
      and(
        eq(availabilityOverride.providerId, providerId),
        eq(availabilityOverride.isActive, true),
      ),
    )

  const existingSlots = await db
    .select({ startsAt: bookingSlot.startsAt })
    .from(bookingSlot)
    .where(eq(bookingSlot.providerId, providerId))
  const existingStarts = new Set(
    existingSlots.map((s) => s.startsAt.getTime()),
  )

  const blackoutRanges = await fetchBlackoutRanges(providerId)

  const expected = computeExpectedSlots(
    activeTemplates,
    activeOverrides,
    blackoutRanges,
    today,
    daysAhead,
  )

  let skippedPastCount = 0
  const newSlots: Array<{
    id: string
    providerId: string
    startsAt: Date
    endsAt: Date
    isBlocked: boolean
  }> = []

  for (const s of expected) {
    if (s.startsAt.getTime() < now.getTime()) {
      skippedPastCount++
      continue
    }
    if (existingStarts.has(s.startsAt.getTime())) continue

    newSlots.push({
      id: randomUUID(),
      providerId,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      isBlocked: s.isBlocked,
    })
  }

  if (newSlots.length === 0) {
    return {
      providerId,
      generatedCount: 0,
      skippedPastCount,
    }
  }

  await db
    .insert(bookingSlot)
    .values(newSlots)
    .onConflictDoNothing()

  return {
    providerId,
    generatedCount: newSlots.length,
    skippedPastCount,
  }
}

export async function generateSlotsForAllProviders(
  daysAhead: number = DAYS_AHEAD,
): Promise<
  Record<
    string,
    { generatedCount: number; skippedPastCount: number } | { error: string }
  >
> {
  const providersWithTemplates = await db
    .selectDistinct({ id: availabilityTemplate.providerId })
    .from(availabilityTemplate)
    .where(eq(availabilityTemplate.isActive, true))

  const results: Record<
    string,
    { generatedCount: number; skippedPastCount: number } | { error: string }
  > = {}

  for (const { id } of providersWithTemplates) {
    try {
      results[id] = await generateSlotsForProvider(id, daysAhead)
    } catch (err) {
      console.error(
        `[slot-generation] Failed for provider ${id}:`,
        err instanceof Error ? err.message : String(err),
      )
      results[id] = {
        error: err instanceof Error ? err.message : String(err),
      }
    }
  }

  return results
}

export type BlackoutEffectResult = {
  affectedSlots: number
  bookedBlocked: number
}

export async function applyBlackoutToSlots(
  providerId: string,
  startDate: string,
  endDate: string,
): Promise<BlackoutEffectResult> {
  const [sy, sm, sd] = startDate.split("-").map(Number)
  const [ey, em, ed] = endDate.split("-").map(Number)
  const rangeStart = buildDateFromParts(sy, sm - 1, sd, 0, 0).getTime()
  const rangeEnd = buildDateFromParts(ey, em - 1, ed, 23, 59).getTime()

  const affected = await db
    .update(bookingSlot)
    .set({ isBlocked: true, updatedAt: new Date() })
    .where(
      and(
        eq(bookingSlot.providerId, providerId),
        eq(bookingSlot.isBooked, false),
        eq(bookingSlot.isBlocked, false),
        gte(bookingSlot.startsAt, new Date(rangeStart)),
        lte(bookingSlot.startsAt, new Date(rangeEnd)),
      ),
    )
    .returning({ startsAt: bookingSlot.startsAt })

  return {
    affectedSlots: affected.length,
    bookedBlocked: 0,
  }
}

export async function unblockSlotsForBlackout(
  providerId: string,
  startDate: string,
  endDate: string,
): Promise<number> {
  const [sy, sm, sd] = startDate.split("-").map(Number)
  const [ey, em, ed] = endDate.split("-").map(Number)
  const rangeStart = buildDateFromParts(sy, sm - 1, sd, 0, 0).getTime()
  const rangeEnd = buildDateFromParts(ey, em - 1, ed, 23, 59).getTime()

  const unblocked = await db
    .update(bookingSlot)
    .set({ isBlocked: false, updatedAt: new Date() })
    .where(
      and(
        eq(bookingSlot.providerId, providerId),
        eq(bookingSlot.isBooked, false),
        eq(bookingSlot.isBlocked, true),
        gte(bookingSlot.startsAt, new Date(rangeStart)),
        lte(bookingSlot.startsAt, new Date(rangeEnd)),
      ),
    )
    .returning({ startsAt: bookingSlot.startsAt })

  return unblocked.length
}

async function fetchBlackoutRanges(
  providerId: string,
): Promise<BlackoutRange[]> {
  const rows = await db
    .select({
      startDate: providerBlackout.startDate,
      endDate: providerBlackout.endDate,
    })
    .from(providerBlackout)
    .where(eq(providerBlackout.providerId, providerId))

  return rows.map((b) => {
    const [sy, sm, sd] = b.startDate.split("-").map(Number)
    const [ey, em, ed] = b.endDate.split("-").map(Number)
    return {
      start: buildDateFromParts(sy, sm - 1, sd, 0, 0).getTime(),
      end: buildDateFromParts(ey, em - 1, ed, 23, 59).getTime(),
    }
  })
}

export type ReconcileResult = {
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

export async function reconcileSlotsForProvider(
  providerId: string,
  daysAhead: number = 28,
): Promise<ReconcileResult> {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const activeTemplates = await db
    .select()
    .from(availabilityTemplate)
    .where(
      and(
        eq(availabilityTemplate.providerId, providerId),
        eq(availabilityTemplate.isActive, true),
      ),
    )

  const activeOverrides = await db
    .select()
    .from(availabilityOverride)
    .where(
      and(
        eq(availabilityOverride.providerId, providerId),
        eq(availabilityOverride.isActive, true),
      ),
    )

  const blackoutRanges = await fetchBlackoutRanges(providerId)

  const expectedSlots = computeExpectedSlots(
    activeTemplates,
    activeOverrides,
    blackoutRanges,
    today,
    daysAhead,
  )
  const expectedStartsSet = new Set(
    expectedSlots.map((s) => s.startsAt.getTime()),
  )

  let removed = 0
  let added = 0
  let staleBookedSlots: ReconcileResult["staleBookedSlots"] = []

  await db.transaction(async (tx) => {
    const allFutureSlots = await tx
      .select({
        id: bookingSlot.id,
        startsAt: bookingSlot.startsAt,
        endsAt: bookingSlot.endsAt,
        isBooked: bookingSlot.isBooked,
      })
      .from(bookingSlot)
      .where(
        and(
          eq(bookingSlot.providerId, providerId),
          gte(bookingSlot.startsAt, now),
        ),
      )

    const staleUnbookedIds: string[] = []
    const staleBooked: Array<{
      slotId: string
      startsAt: Date
      endsAt: Date
    }> = []

    for (const slot of allFutureSlots) {
      if (expectedStartsSet.has(slot.startsAt.getTime())) continue
      if (slot.isBooked) {
        staleBooked.push({
          slotId: slot.id,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
        })
      } else {
        staleUnbookedIds.push(slot.id)
      }
    }

    if (staleUnbookedIds.length > 0) {
      await tx
        .delete(bookingSlot)
        .where(
          and(
            eq(bookingSlot.providerId, providerId),
            eq(bookingSlot.isBooked, false),
            inArray(bookingSlot.id, staleUnbookedIds),
          ),
        )
    }
    removed = staleUnbookedIds.length

    const futureExpected = expectedSlots.filter(
      (s) => s.startsAt.getTime() >= now.getTime(),
    )
    if (futureExpected.length > 0) {
      const toInsert = futureExpected.map((s) => ({
        id: randomUUID(),
        providerId,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        isBlocked: s.isBlocked,
      }))
      const inserted = await tx
        .insert(bookingSlot)
        .values(toInsert)
        .onConflictDoNothing()
        .returning()
      added = inserted.length
    }

    if (staleBooked.length > 0) {
      const slotIds = staleBooked.map((s) => s.slotId)
      const bookingRows = await tx
        .select({
          id: booking.id,
          slotId: booking.slotId,
          guestName: booking.guestName,
          userId: booking.userId,
        })
        .from(booking)
        .where(inArray(booking.slotId, slotIds))

      const bookingInfoBySlot = new Map<
        string,
        { bookingId: string; customerName: string }
      >()
      for (const row of bookingRows) {
        let customerName = row.guestName ?? "Guest"
        if (row.userId) {
          const [u] = await tx
            .select({ name: user.name })
            .from(user)
            .where(eq(user.id, row.userId))
            .limit(1)
          if (u?.name) customerName = u.name
        }
        bookingInfoBySlot.set(row.slotId, {
          bookingId: row.id,
          customerName,
        })
      }

      staleBookedSlots = staleBooked.map((s) => ({
        bookingId: bookingInfoBySlot.get(s.slotId)?.bookingId ?? "",
        slotId: s.slotId,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        customerName:
          bookingInfoBySlot.get(s.slotId)?.customerName ?? "Guest",
      }))
    }
  })

  return { removed, added, staleBookedSlots }
}
