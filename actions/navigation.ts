"use server"

import { randomUUID } from "crypto"
import { and, eq, isNull, max as drizzleMax } from "drizzle-orm"
import { revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { navItem } from "@/db/schema"
import { auth } from "@/lib/auth"
import { navItemSchema, formatZodError } from "@/validation"

export type NavItemInput = {
  label: string
  linkType: "category" | "page" | "external"
  categoryId?: string | null
  customUrl?: string | null
  columnGroup?: string | null
  badge?: string | null
  position?: number
  isActive?: boolean
}

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

export async function createNavItem(
  input: NavItemInput & { parentId?: string | null },
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = navItemSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  if (input.parentId) {
    const [parent] = await db
      .select({ id: navItem.id, parentId: navItem.parentId })
      .from(navItem)
      .where(eq(navItem.id, input.parentId))
      .limit(1)

    if (!parent) {
      return { success: false, message: "Parent nav item not found." }
    }
    if (parent.parentId) {
      return {
        success: false,
        message: "Cannot nest more than one level deep. Items can only be children of top-level items.",
      }
    }
  }

  const whereClause = input.parentId
    ? eq(navItem.parentId, input.parentId)
    : isNull(navItem.parentId)

  const [maxRow] = await db
    .select({ maxPos: drizzleMax(navItem.position) })
    .from(navItem)
    .where(whereClause)

  const nextPosition = input.position ?? ((maxRow?.maxPos ?? 0) + 1)

  try {
    const [created] = await db
      .insert(navItem)
      .values({
        id: randomUUID(),
        label: input.label,
        linkType: input.linkType,
        categoryId: input.categoryId ?? null,
        customUrl: input.customUrl ?? null,
        columnGroup: input.columnGroup ?? null,
        badge: input.badge ?? null,
        parentId: input.parentId ?? null,
        position: nextPosition,
        isActive: input.isActive ?? true,
      })
      .returning()

    revalidateTag("navigation", "max")
    return { success: true, navItem: created }
  } catch (error) {
    console.error(error)
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to create nav item",
    }
  }
}

export async function updateNavItem(id: string, input: Partial<NavItemInput>) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const [existing] = await db
    .select()
    .from(navItem)
    .where(eq(navItem.id, id))
    .limit(1)

  if (!existing) {
    return { success: false, message: "Nav item not found." }
  }

  const merged = {
    label: input.label ?? existing.label,
    linkType: input.linkType ?? existing.linkType,
    categoryId: input.categoryId !== undefined ? input.categoryId : existing.categoryId,
    customUrl: input.customUrl !== undefined ? input.customUrl : existing.customUrl,
    columnGroup: input.columnGroup !== undefined ? input.columnGroup : existing.columnGroup,
    badge: input.badge !== undefined ? input.badge : existing.badge,
    position: input.position ?? existing.position,
    isActive: input.isActive ?? existing.isActive,
  }

  const parsed = navItemSchema.safeParse(merged)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  if (merged.linkType === "category") {
    merged.customUrl = null
  } else {
    merged.categoryId = null
  }

  try {
    const [updated] = await db
      .update(navItem)
      .set({
        label: merged.label,
        linkType: merged.linkType,
        categoryId: merged.categoryId,
        customUrl: merged.customUrl,
        columnGroup: merged.columnGroup,
        badge: merged.badge,
        position: merged.position,
        isActive: merged.isActive,
      })
      .where(eq(navItem.id, id))
      .returning()

    if (!updated) {
      return { success: false, message: "Nav item not found" }
    }

    revalidateTag("navigation", "max")
    return { success: true, navItem: updated }
  } catch (error) {
    console.error(error)
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to update nav item",
    }
  }
}

export async function deleteNavItem(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [deleted] = await db
      .delete(navItem)
      .where(eq(navItem.id, id))
      .returning()

    if (!deleted) {
      return { success: false, message: "Nav item not found" }
    }

    revalidateTag("navigation", "max")
    return { success: true }
  } catch (error) {
    console.error(error)
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to delete nav item",
    }
  }
}

export async function reorderNavItems(
  parentId: string | null,
  orderedIds: string[],
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    await db.transaction(async (tx) => {
      const whereClause = parentId
        ? eq(navItem.parentId, parentId)
        : isNull(navItem.parentId)

      for (let idx = 0; idx < orderedIds.length; idx++) {
        await tx
          .update(navItem)
          .set({ position: idx })
          .where(and(eq(navItem.id, orderedIds[idx]), whereClause))
      }
    })

    revalidateTag("navigation", "max")
    return { success: true }
  } catch (error) {
    console.error(error)
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to reorder nav items",
    }
  }
}

export async function toggleNavItemActive(id: string, isActive: boolean) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [updated] = await db
      .update(navItem)
      .set({ isActive })
      .where(eq(navItem.id, id))
      .returning()

    if (!updated) {
      return { success: false, message: "Nav item not found" }
    }

    revalidateTag("navigation", "max")
    return { success: true }
  } catch (error) {
    console.error(error)
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to toggle nav item",
    }
  }
}

export async function countNavItemChildren(id: string): Promise<number> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return 0

  const rows = await db
    .select({ id: navItem.id })
    .from(navItem)
    .where(eq(navItem.parentId, id))

  return rows.length
}
