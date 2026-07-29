import { cacheLife, cacheTag } from "next/cache"
import { asc, eq, and, sql } from "drizzle-orm"

import { db } from "@/db"
import { brand } from "@/db/schema"

export type BrandRow = {
  id: string
  name: string
  slug: string
  description: string | null
  logo: string | null
  website: string | null
  isActive: boolean
  showOnHome: boolean
}

export async function getBrands() {
  "use cache"
  cacheLife("hours")
  cacheTag("brands")

  const rows = await db
    .select()
    .from(brand)
    .orderBy(asc(brand.name))

  return rows.map(
    (row) =>
      ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        logo: row.logo,
        website: row.website,
        isActive: row.isActive,
        showOnHome: row.showOnHome,
      }) satisfies BrandRow,
  )
}

export async function getBrandsManager({ page = 1, pageSize = 10 }: { page?: number; pageSize?: number } = {}) {
  const totalResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(brand)

  const total = Number(totalResult[0].count)
  const totalPages = Math.ceil(total / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const offset = (safePage - 1) * pageSize

  const rows = await db
    .select()
    .from(brand)
    .orderBy(asc(brand.name))
    .limit(pageSize)
    .offset(offset)

  return {
    brands: rows.map(
      (row) =>
        ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description,
          logo: row.logo,
          website: row.website,
          isActive: row.isActive,
          showOnHome: row.showOnHome,
        }) satisfies BrandRow,
    ),
    total,
    totalPages,
    page: safePage,
    pageSize,
  }
}

export async function getBrandById(id: string) {
  const [row] = await db.select().from(brand).where(eq(brand.id, id)).limit(1)
  return row || null
}

export async function getHomePageBrands() {
  "use cache"
  cacheLife("hours")
  cacheTag("brands")

  const rows = await db
    .select()
    .from(brand)
    .where(and(eq(brand.isActive, true), eq(brand.showOnHome, true)))
    .orderBy(asc(brand.name))

  return rows.map(
    (row: typeof brand.$inferSelect) =>
      ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        logo: row.logo,
        website: row.website,
        isActive: row.isActive,
        showOnHome: row.showOnHome,
      }) satisfies BrandRow,
  )
}
