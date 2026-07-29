import { eq, sql } from "drizzle-orm"

import { db } from "@/db"
import { shippingSettings, shippingZone } from "@/db/schema"

export type ShippingCostResult = {
  cost: number
  zoneName: string | null
}

export async function getShippingCostForDistrict(
  district: string,
): Promise<ShippingCostResult> {
  const trimmed = district.trim()
  if (!trimmed) {
    const settings = await getOrCreateShippingSettings()
    return { cost: Number(settings.defaultRate), zoneName: null }
  }

  // Find active zone containing this district (GIN @> lookup)
  const zones = await db
    .select({
      id: shippingZone.id,
      name: shippingZone.name,
      rate: shippingZone.rate,
    })
    .from(shippingZone)
    .where(
      sql`${shippingZone.isActive} = true AND ${shippingZone.districts} @> ARRAY[${trimmed}::text]`,
    )
    .limit(1)

  if (zones.length > 0) {
    return { cost: Number(zones[0].rate), zoneName: zones[0].name }
  }

  // Fallback to default rate
  const settings = await getOrCreateShippingSettings()
  return { cost: Number(settings.defaultRate), zoneName: null }
}

export async function getOrCreateShippingSettings() {
  const rows = await db
    .select()
    .from(shippingSettings)
    .where(eq(shippingSettings.isActive, true))
    .limit(1)

  if (rows.length > 0) return rows[0]

  // Auto-create with ₹100 placeholder (admin should configure)
  const id = crypto.randomUUID()
  const now = new Date()
  await db.insert(shippingSettings).values({
    id,
    defaultRate: "100",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  })

  return {
    id,
    defaultRate: "100",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }
}

export async function getShippingZonesForAdmin({
  page = 1,
  pageSize = 10,
}: {
  page?: number
  pageSize?: number
} = {}) {
  const countRows = await db
    .select({ count: sql<number>`count(*)` })
    .from(shippingZone)

  const total = Number(countRows[0]?.count ?? 0)
  const totalPages = Math.ceil(total / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const offset = (safePage - 1) * pageSize

  const zones = await db
    .select()
    .from(shippingZone)
    .orderBy(sql`${shippingZone.name} ASC`)
    .limit(pageSize)
    .offset(offset)

  return { zones, total, totalPages, page: safePage, pageSize }
}

export async function getShippingSettingsForAdmin() {
  return getOrCreateShippingSettings()
}
