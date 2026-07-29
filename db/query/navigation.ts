import { cacheLife, cacheTag } from "next/cache"
import { asc, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { navItem, category } from "@/db/schema"

export type PublicNavChild = {
  id: string
  label: string
  href: string
  external: boolean
  badge: string | null
  categoryId: string | null
}

export type PublicNavColumn = {
  title: string
  children: PublicNavChild[]
}

export type PublicNavItem = {
  id: string
  label: string
  href: string
  external: boolean
  columns: PublicNavColumn[]
}

export type AdminNavChild = {
  id: string
  label: string
  linkType: "category" | "page" | "external"
  categoryId: string | null
  customUrl: string | null
  columnGroup: string | null
  badge: string | null
  position: number
  isActive: boolean
  href: string
  external: boolean
}

export type AdminNavItem = {
  id: string
  label: string
  linkType: "category" | "page" | "external"
  categoryId: string | null
  customUrl: string | null
  columnGroup: string | null
  badge: string | null
  parentId: string | null
  position: number
  isActive: boolean
  href: string
  external: boolean
  children: AdminNavChild[]
}

async function resolveHref(
  linkType: string,
  customUrl: string | null,
  categorySlug: string | null,
): Promise<{ href: string; external: boolean }> {
  switch (linkType) {
    case "category": {
      if (!categorySlug) return { href: "/shop", external: false }
      return { href: `/shop?category=${categorySlug}`, external: false }
    }
    case "external": {
      return { href: customUrl || "/", external: true }
    }
    default: {
      return { href: customUrl || "/", external: false }
    }
  }
}

function groupChildrenByColumn(
  children: Array<AdminNavChild & { position: number }>,
): PublicNavColumn[] {
  const groupMap = new Map<string, PublicNavChild[]>()
  const ungrouped: PublicNavChild[] = []

  for (const child of children) {
    const group = child.columnGroup
    if (group) {
      if (!groupMap.has(group)) groupMap.set(group, [])
      groupMap.get(group)!.push({
        id: child.id,
        label: child.label,
        href: child.href,
        external: child.external,
        badge: child.badge,
        categoryId: child.categoryId,
      })
    } else {
      ungrouped.push({
        id: child.id,
        label: child.label,
        href: child.href,
        external: child.external,
        badge: child.badge,
        categoryId: child.categoryId,
      })
    }
  }

  const columns: PublicNavColumn[] = []

  for (const [title, items] of groupMap) {
    columns.push({ title, children: items })
  }

  if (ungrouped.length > 0) {
    columns.push({ title: "", children: ungrouped })
  }

  return columns
}

export async function getPublicNavigation(): Promise<PublicNavItem[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("navigation")

  const topLevelItems = await db
    .select({
      id: navItem.id,
      label: navItem.label,
      linkType: navItem.linkType,
      customUrl: navItem.customUrl,
      categoryId: navItem.categoryId,
      position: navItem.position,
      isActive: navItem.isActive,
      categorySlug: category.slug,
    })
    .from(navItem)
    .leftJoin(category, eq(navItem.categoryId, category.id))
    .where(isNull(navItem.parentId))
    .orderBy(asc(navItem.position))

  const items: PublicNavItem[] = []

  for (const topItem of topLevelItems) {
    if (!topItem.isActive) continue
    if (topItem.linkType === "category" && !topItem.categorySlug) continue

    const { href, external } = await resolveHref(
      topItem.linkType,
      topItem.customUrl,
      topItem.categorySlug,
    )

    const childRows = await db
      .select({
        id: navItem.id,
        label: navItem.label,
        linkType: navItem.linkType,
        customUrl: navItem.customUrl,
        categoryId: navItem.categoryId,
        columnGroup: navItem.columnGroup,
        badge: navItem.badge,
        position: navItem.position,
        isActive: navItem.isActive,
        categorySlug: category.slug,
      })
      .from(navItem)
      .leftJoin(category, eq(navItem.categoryId, category.id))
      .where(eq(navItem.parentId, topItem.id))
      .orderBy(asc(navItem.position))

    const activeChildren: Array<AdminNavChild & { position: number }> = []

    for (const child of childRows) {
      if (!child.isActive) continue
      if (child.linkType === "category" && !child.categorySlug) continue

      const childHref = await resolveHref(
        child.linkType,
        child.customUrl,
        child.categorySlug,
      )

      activeChildren.push({
        id: child.id,
        label: child.label,
        linkType: child.linkType as "category" | "page" | "external",
        categoryId: child.categoryId,
        customUrl: child.customUrl,
        columnGroup: child.columnGroup,
        badge: child.badge,
        position: child.position,
        isActive: child.isActive,
        href: childHref.href,
        external: childHref.external,
      })
    }

    items.push({
      id: topItem.id,
      label: topItem.label,
      href,
      external,
      columns: groupChildrenByColumn(activeChildren),
    })
  }

  return items
}

export async function getAdminNavigation(): Promise<AdminNavItem[]> {
  const topLevelItems = await db
    .select({
      id: navItem.id,
      label: navItem.label,
      linkType: navItem.linkType,
      customUrl: navItem.customUrl,
      categoryId: navItem.categoryId,
      position: navItem.position,
      isActive: navItem.isActive,
      categorySlug: category.slug,
    })
    .from(navItem)
    .leftJoin(category, eq(navItem.categoryId, category.id))
    .where(isNull(navItem.parentId))
    .orderBy(asc(navItem.position))

  const items: AdminNavItem[] = []

  for (const topItem of topLevelItems) {
    const { href, external } = await resolveHref(
      topItem.linkType,
      topItem.customUrl,
      topItem.categorySlug,
    )

    const childRows = await db
      .select({
        id: navItem.id,
        label: navItem.label,
        linkType: navItem.linkType,
        customUrl: navItem.customUrl,
        categoryId: navItem.categoryId,
        columnGroup: navItem.columnGroup,
        badge: navItem.badge,
        position: navItem.position,
        isActive: navItem.isActive,
        categorySlug: category.slug,
      })
      .from(navItem)
      .leftJoin(category, eq(navItem.categoryId, category.id))
      .where(eq(navItem.parentId, topItem.id))
      .orderBy(asc(navItem.position))

    const children: AdminNavChild[] = []

    for (const child of childRows) {
      const childHref = await resolveHref(
        child.linkType,
        child.customUrl,
        child.categorySlug,
      )

      children.push({
        id: child.id,
        label: child.label,
        linkType: child.linkType as "category" | "page" | "external",
        categoryId: child.categoryId,
        customUrl: child.customUrl,
        columnGroup: child.columnGroup,
        badge: child.badge,
        position: child.position,
        isActive: child.isActive,
        href: childHref.href,
        external: childHref.external,
      })
    }

    items.push({
      id: topItem.id,
      label: topItem.label,
      linkType: topItem.linkType as "category" | "page" | "external",
      categoryId: topItem.categoryId,
      customUrl: topItem.customUrl,
      columnGroup: null,
      badge: null,
      parentId: null,
      position: topItem.position,
      isActive: topItem.isActive,
      href,
      external,
      children,
    })
  }

  return items
}
