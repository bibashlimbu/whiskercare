"use server"

import { z } from "zod"
import { eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { shippingSettings, shippingZone } from "@/db/schema"
import { auth } from "@/lib/auth"
import { getShippingCostForDistrict, getShippingZonesForAdmin, getShippingSettingsForAdmin } from "@/db/query/shipping-zones"
import { NEPAL_DISTRICT_SET } from "@/lib/shipping/districts"
import { formatZodError } from "@/validation"

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

// ── Public: get shipping rate for a district (checkout live preview) ──

export async function getShippingRate(
  district: string,
): Promise<{ cost: number; zoneName: string | null }> {
  return getShippingCostForDistrict(district)
}

// ── Admin: list zones ──

export async function getShippingZones() {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return []

  const result = await getShippingZonesForAdmin()
  return result.zones
}

// ── Admin: get settings ──

export async function getShippingSettings() {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return null

  return getShippingSettingsForAdmin()
}

// ── Admin: create zone ──

const createZoneSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  districts: z.array(z.string()).min(1, "Select at least one district"),
  rate: z.coerce.number().min(0, "Rate must be non-negative"),
})

export type CreateZoneResult =
  | { success: true; message: string }
  | { success: false; message: string }

export async function createShippingZone(
  raw: z.infer<typeof createZoneSchema>,
): Promise<CreateZoneResult> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return { success: false, message: authCheck.message }

  const parsed = createZoneSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const { name, districts, rate } = parsed.data

  // Validate all districts are valid Nepal districts
  const invalidDistricts = districts.filter((d) => !NEPAL_DISTRICT_SET.has(d))
  if (invalidDistricts.length > 0) {
    return {
      success: false,
      message: `Invalid districts: ${invalidDistricts.join(", ")}`,
    }
  }

  // Check for duplicate district names across active zones
  const existingZones = await db
    .select({ id: shippingZone.id, name: shippingZone.name, districts: shippingZone.districts })
    .from(shippingZone)
    .where(eq(shippingZone.isActive, true))

  const overlapping: { zoneName: string; district: string }[] = []
  for (const existing of existingZones) {
    for (const d of districts) {
      if (existing.districts.includes(d)) {
        overlapping.push({ zoneName: existing.name, district: d })
      }
    }
  }

  const id = crypto.randomUUID()
  const now = new Date()

  await db.insert(shippingZone).values({
    id,
    name,
    districts,
    rate: String(rate),
    isActive: true,
    createdAt: now,
    updatedAt: now,
  })

  revalidatePath("/admin/shipping")

  const warning =
    overlapping.length > 0
      ? ` Warning: districts ${overlapping.map((o) => `${o.district} (in ${o.zoneName})`).join(", ")} overlap with existing zones.`
      : ""

  return { success: true, message: `Zone "${name}" created.${warning}` }
}

// ── Admin: update zone ──

export async function updateShippingZone(
  id: string,
  raw: z.infer<typeof createZoneSchema>,
): Promise<CreateZoneResult> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return { success: false, message: authCheck.message }

  const parsed = createZoneSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const { name, districts, rate } = parsed.data

  const invalidDistricts = districts.filter((d) => !NEPAL_DISTRICT_SET.has(d))
  if (invalidDistricts.length > 0) {
    return {
      success: false,
      message: `Invalid districts: ${invalidDistricts.join(", ")}`,
    }
  }

  // Check overlap (excluding this zone)
  const existingZones = await db
    .select({ id: shippingZone.id, name: shippingZone.name, districts: shippingZone.districts })
    .from(shippingZone)
    .where(sql`${shippingZone.isActive} = true AND ${shippingZone.id} != ${id}`)

  const overlapping: { zoneName: string; district: string }[] = []
  for (const existing of existingZones) {
    for (const d of districts) {
      if (existing.districts.includes(d)) {
        overlapping.push({ zoneName: existing.name, district: d })
      }
    }
  }

  await db
    .update(shippingZone)
    .set({
      name,
      districts,
      rate: String(rate),
      updatedAt: new Date(),
    })
    .where(eq(shippingZone.id, id))

  revalidatePath("/admin/shipping")

  const warning =
    overlapping.length > 0
      ? ` Warning: districts ${overlapping.map((o) => `${o.district} (in ${o.zoneName})`).join(", ")} overlap with existing zones.`
      : ""

  return { success: true, message: `Zone "${name}" updated.${warning}` }
}

// ── Admin: delete zone ──

export async function deleteShippingZone(
  id: string,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return { success: false, message: authCheck.message }

  await db.delete(shippingZone).where(eq(shippingZone.id, id))
  revalidatePath("/admin/shipping")

  return { success: true, message: "Zone deleted." }
}

// ── Admin: toggle zone active state ──

export async function toggleShippingZone(
  id: string,
  isActive: boolean,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return { success: false, message: authCheck.message }

  await db
    .update(shippingZone)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(shippingZone.id, id))

  revalidatePath("/admin/shipping")

  return { success: true, message: isActive ? "Zone activated." : "Zone deactivated." }
}

// ── Admin: update settings ──

const updateSettingsSchema = z.object({
  defaultRate: z.coerce.number().min(0, "Rate must be non-negative"),
})

export async function updateShippingSettings(
  raw: z.infer<typeof updateSettingsSchema>,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return { success: false, message: authCheck.message }

  const parsed = updateSettingsSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, message: "Invalid input" }
  }

  const existing = await getShippingSettingsForAdmin()

  await db
    .update(shippingSettings)
    .set({
      defaultRate: String(parsed.data.defaultRate),
      updatedAt: new Date(),
    })
    .where(eq(shippingSettings.id, existing.id))

  revalidatePath("/admin/shipping")

  return { success: true, message: "Default shipping rate updated." }
}
