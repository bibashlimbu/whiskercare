"use server"

import { randomUUID } from "crypto"

import { asc, desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { hotPick } from "@/db/schema"
import { getHotPicksCombinedList } from "@/db/query/hot-picks"
import { auth } from "@/lib/auth"
import { hotPickSchema, hotPickUpdateSchema, hotPickReorderSchema, formatZodError } from "@/validation"

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

export async function addHotPick(input: { productId: string }) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = hotPickSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const currentMax = await db
    .select({ position: hotPick.position })
    .from(hotPick)
    .orderBy(desc(hotPick.position))
    .limit(1)

  const nextPosition = (currentMax[0]?.position ?? 0) + 1

  await db.insert(hotPick).values({
    id: randomUUID(),
    productId: parsed.data.productId,
    position: nextPosition,
  })

  revalidatePath("/admin/hot-picks")
  revalidatePath("/")

  return { success: true as const }
}

export async function removeHotPick(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  await db.delete(hotPick).where(eq(hotPick.id, id))

  revalidatePath("/admin/hot-picks")
  revalidatePath("/")

  return { success: true as const }
}

export async function reorderHotPicks(ids: string[]) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = hotPickReorderSchema.safeParse({ ids })
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: hotPick.id })
      .from(hotPick)

    const nextOrder = new Map<string, number>()
    parsed.data.ids.forEach((id, index) => {
      nextOrder.set(id, index + 1)
    })

    const omitted = existing.filter((s) => !ids.includes(s.id))
    const omittedStart = ids.length + 1
    omitted
      .map((item, index) => ({ id: item.id, order: omittedStart + index }))
      .forEach(({ id, order }) => nextOrder.set(id, order))

    await Promise.all(
      Array.from(nextOrder.entries()).map(([id, position]) =>
        tx
          .update(hotPick)
          .set({ position, updatedAt: new Date() })
          .where(eq(hotPick.id, id)),
      ),
    )
  })

  revalidatePath("/admin/hot-picks")
  revalidatePath("/")

  return { success: true as const }
}

export async function getHotPicksPage({ page = 1, pageSize = 10 }: { page?: number; pageSize?: number }) {
  try {
    const { title, combined } = await getHotPicksCombinedList()
    const total = combined.length
    const start = (page - 1) * pageSize
    const end = start + pageSize
    const products = combined.slice(start, end)

    return {
      success: true as const,
      title,
      products,
      page,
      pageSize,
      total,
      hasMore: end < total,
    }
  } catch {
    return { success: false as const, message: "Failed to load hot picks" }
  }
}

export async function updateHotPick(
  id: string,
  input: { isActive?: boolean; label?: string | null },
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = hotPickUpdateSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  await db
    .update(hotPick)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(hotPick.id, id))

  revalidatePath("/admin/hot-picks")
  revalidatePath("/")

  return { success: true as const }
}
