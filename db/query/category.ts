import { cacheLife, cacheTag } from "next/cache"
import { and, asc, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { category } from "@/db/schema"

export type CategoryNode = {
  id: string
  name: string
  slug: string
  description: string | null
  image: string | null
  sortOrder: number
  isActive: boolean
  showOnHome: boolean
  parentId: string | null
  children: CategoryNode[]
}

export type RootCategory = {
  id: string
  name: string
  slug: string
  description: string | null
  image: string | null
  sortOrder: number
}

export async function getRootCategories() {
  "use cache"
  cacheLife("hours")
  cacheTag("categories")

  const rows = await db
    .select()
    .from(category)
    .where(and(eq(category.isActive, true), isNull(category.parentId)))
    .orderBy(asc(category.sortOrder))

  return rows.map(
    (row) =>
      ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        image: row.image,
        sortOrder: row.sortOrder,
      }) satisfies RootCategory,
  )
}

export async function getHomePageCategories() {
  "use cache"
  cacheLife("hours")
  cacheTag("categories")

  const rows = await db
    .select()
    .from(category)
    .where(and(eq(category.isActive, true), eq(category.showOnHome, true), isNull(category.parentId)))
    .orderBy(asc(category.sortOrder))

  return rows.map(
    (row) =>
      ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        image: row.image,
        sortOrder: row.sortOrder,
      }) satisfies RootCategory,
  )
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("categories")

  const all = await db
    .select()
    .from(category)
    .orderBy(asc(category.sortOrder))

  const map = new Map<string, CategoryNode>()
  const roots: CategoryNode[] = []

  for (const row of all) {
    map.set(row.id, {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      image: row.image,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      showOnHome: row.showOnHome,
      parentId: row.parentId,
      children: [],
    })
  }

  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node)
    } else if (!node.parentId) {
      roots.push(node)
    }
  }

  return roots
}

export async function getCategoryTreeManager({ page = 1, pageSize = 10 }: { page?: number; pageSize?: number } = {}) {
  const all = await db
    .select()
    .from(category)
    .orderBy(asc(category.sortOrder))

  const map = new Map<string, CategoryNode>()
  const roots: CategoryNode[] = []

  for (const row of all) {
    map.set(row.id, {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      image: row.image,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      showOnHome: row.showOnHome,
      parentId: row.parentId,
      children: [],
    })
  }

  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node)
    } else if (!node.parentId) {
      roots.push(node)
    }
  }

  const countActive = (nodes: CategoryNode[]): number =>
    nodes.reduce((sum, node) => sum + (node.isActive ? 1 : 0) + countActive(node.children), 0)
  const countAll = (nodes: CategoryNode[]): number =>
    nodes.reduce((sum, node) => sum + 1 + countAll(node.children), 0)

  const totalActive = countActive(roots)
  const totalAll = countAll(roots)
  const totalPages = Math.ceil(roots.length / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const start = (safePage - 1) * pageSize
  const slicedRoots = roots.slice(start, start + pageSize)

  return {
    tree: slicedRoots,
    totalPages,
    page: safePage,
    totalActive,
    totalAll,
  }
}

export async function getActiveCategoryTree(): Promise<CategoryNode[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("categories")

  const all = await db
    .select()
    .from(category)
    .where(eq(category.isActive, true))
    .orderBy(asc(category.sortOrder))

  const map = new Map<string, CategoryNode>()
  const roots: CategoryNode[] = []

  for (const row of all) {
    map.set(row.id, {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      image: row.image,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      showOnHome: row.showOnHome,
      parentId: row.parentId,
      children: [],
    })
  }

  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node)
    } else if (!node.parentId) {
      roots.push(node)
    }
  }

  return roots
}

export async function getCategoryById(id: string) {
  const [row] = await db.select().from(category).where(eq(category.id, id)).limit(1)
  return row || null
}

export type CategoryFlat = {
  id: string
  name: string
  slug: string
  parentId: string | null
  isActive: boolean
}

export async function getAllCategoriesFlat() {
  const rows = await db
    .select({
      id: category.id,
      name: category.name,
      slug: category.slug,
      parentId: category.parentId,
      isActive: category.isActive,
    })
    .from(category)
    .orderBy(asc(category.sortOrder))

  return rows satisfies CategoryFlat[]
}
