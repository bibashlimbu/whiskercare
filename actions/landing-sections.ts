"use server"

import { randomUUID } from "crypto"

import { and, desc, eq, ne } from "drizzle-orm"
import { revalidatePath, revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { landingSection, landingSectionProduct, landingSectionRule } from "@/db/schema"
import { auth } from "@/lib/auth"
import { landingSectionSchema, landingSectionUpdateSchema, landingSectionReorderSchema, formatZodError } from "@/validation"

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

export async function createLandingSection(input: {
  title: string
  subtitle?: string | null
  slug?: string | null
  type?: "manual" | "rule"
  displayMode?: "grid" | "carousel"
  columns?: number
  isActive?: boolean
  productLimit?: number
  productIds?: string[]
  categoryId?: string | null
  brandIds?: string[] | null
  minDiscountPercent?: number | null
  maxDiscountPercent?: number | null
  sortBy?: "discount" | "newest" | "best_selling" | "price_asc"
}) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = landingSectionSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  if (parsed.data.slug) {
    const existing = await db
      .select({ id: landingSection.id })
      .from(landingSection)
      .where(eq(landingSection.slug, parsed.data.slug))
      .limit(1)

    if (existing.length > 0) {
      return { success: false as const, message: `A section with the slug "${parsed.data.slug}" already exists.` }
    }
  }

  const currentMax = await db
    .select({ position: landingSection.position })
    .from(landingSection)
    .orderBy(desc(landingSection.position))
    .limit(1)

  const nextPosition = (currentMax[0]?.position ?? 0) + 1
  const sectionId = randomUUID()

  try {
    await db.transaction(async (tx) => {
      await tx.insert(landingSection).values({
        id: sectionId,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle ?? null,
        slug: parsed.data.slug ?? null,
        type: parsed.data.type,
        displayMode: parsed.data.displayMode,
        columns: parsed.data.columns,
        isActive: parsed.data.isActive,
        productLimit: parsed.data.productLimit,
        position: nextPosition,
      })

      if (parsed.data.type === "manual" && parsed.data.productIds.length > 0) {
        await tx.insert(landingSectionProduct).values(
          parsed.data.productIds.map((productId, index) => ({
            id: randomUUID(),
            sectionId,
            productId,
            position: index + 1,
          })),
        )
      }

      if (parsed.data.type === "rule") {
        await tx.insert(landingSectionRule).values({
          sectionId,
          categoryId: parsed.data.categoryId ?? null,
          brandIds: parsed.data.brandIds ?? null,
          minDiscountPercent: parsed.data.minDiscountPercent ?? null,
          maxDiscountPercent: parsed.data.maxDiscountPercent ?? null,
          sortBy: parsed.data.sortBy,
        })
      }
    })
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Failed to create landing section" }
  }

  revalidateTag("landing-sections", "max")
  revalidatePath("/admin/landing-sections")
  revalidatePath("/")

  return { success: true as const, sectionId }
}

export async function updateLandingSection(
  id: string,
  input: {
    title?: string
    subtitle?: string | null
    slug?: string | null
    type?: "manual" | "rule"
    displayMode?: "grid" | "carousel"
    columns?: number
    isActive?: boolean
    productLimit?: number
    productIds?: string[]
    categoryId?: string | null
    brandIds?: string[] | null
    minDiscountPercent?: number | null
    maxDiscountPercent?: number | null
    sortBy?: "discount" | "newest" | "best_selling" | "price_asc"
  },
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = landingSectionUpdateSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  if (parsed.data.slug !== undefined && parsed.data.slug) {
    const existing = await db
      .select({ id: landingSection.id })
      .from(landingSection)
      .where(and(eq(landingSection.slug, parsed.data.slug), ne(landingSection.id, id)))
      .limit(1)

    if (existing.length > 0) {
      return { success: false as const, message: `A section with the slug "${parsed.data.slug}" already exists.` }
    }
  }

  try {
    await db.transaction(async (tx) => {
      const updateData: Record<string, unknown> = {}
      if (parsed.data.title !== undefined) updateData.title = parsed.data.title
      if (parsed.data.subtitle !== undefined) updateData.subtitle = parsed.data.subtitle
      if (parsed.data.slug !== undefined) updateData.slug = parsed.data.slug
      if (parsed.data.type !== undefined) updateData.type = parsed.data.type
      if (parsed.data.displayMode !== undefined) updateData.displayMode = parsed.data.displayMode
      if (parsed.data.columns !== undefined) updateData.columns = parsed.data.columns
      if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive
      if (parsed.data.productLimit !== undefined) updateData.productLimit = parsed.data.productLimit

      if (Object.keys(updateData).length > 0) {
        await tx
          .update(landingSection)
          .set(updateData)
          .where(eq(landingSection.id, id))
      }

      if (parsed.data.productIds !== undefined) {
        await tx.delete(landingSectionProduct).where(eq(landingSectionProduct.sectionId, id))

        if (parsed.data.productIds.length > 0) {
          await tx.insert(landingSectionProduct).values(
            parsed.data.productIds.map((productId, index) => ({
              id: randomUUID(),
              sectionId: id,
              productId,
              position: index + 1,
            })),
          )
        }
      }

      if (parsed.data.type === "rule" || (parsed.data.categoryId !== undefined || parsed.data.brandIds !== undefined || parsed.data.minDiscountPercent !== undefined || parsed.data.maxDiscountPercent !== undefined || parsed.data.sortBy !== undefined)) {
        const existingRule = await tx
          .select()
          .from(landingSectionRule)
          .where(eq(landingSectionRule.sectionId, id))
          .limit(1)
          .then((r) => r[0] ?? null)

        const ruleData: Record<string, unknown> = {}
        if (parsed.data.categoryId !== undefined) ruleData.categoryId = parsed.data.categoryId
        if (parsed.data.brandIds !== undefined) ruleData.brandIds = parsed.data.brandIds
        if (parsed.data.minDiscountPercent !== undefined) ruleData.minDiscountPercent = parsed.data.minDiscountPercent
        if (parsed.data.maxDiscountPercent !== undefined) ruleData.maxDiscountPercent = parsed.data.maxDiscountPercent
        if (parsed.data.sortBy !== undefined) ruleData.sortBy = parsed.data.sortBy

        if (Object.keys(ruleData).length > 0) {
          if (existingRule) {
            await tx
              .update(landingSectionRule)
              .set(ruleData)
              .where(eq(landingSectionRule.sectionId, id))
          } else {
            await tx.insert(landingSectionRule).values({
              sectionId: id,
              categoryId: (ruleData.categoryId as string | null) ?? null,
              brandIds: (ruleData.brandIds as string[] | null) ?? null,
              minDiscountPercent: (ruleData.minDiscountPercent as number | null) ?? null,
              maxDiscountPercent: (ruleData.maxDiscountPercent as number | null) ?? null,
              sortBy: (ruleData.sortBy as "discount" | "newest" | "best_selling" | "price_asc") ?? "discount",
            })
          }
        }
      }
    })
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Failed to update landing section" }
  }

  revalidateTag("landing-sections", "max")
  revalidatePath("/admin/landing-sections")
  revalidatePath("/")

  return { success: true as const }
}

export async function deleteLandingSection(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    await db.delete(landingSection).where(eq(landingSection.id, id))
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Failed to delete landing section" }
  }

  revalidateTag("landing-sections", "max")
  revalidatePath("/admin/landing-sections")
  revalidatePath("/")

  return { success: true as const }
}

export async function reorderLandingSections(ids: string[]) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = landingSectionReorderSchema.safeParse({ ids })
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  try {
    await db.transaction(async (tx) => {
      await Promise.all(
        parsed.data.ids.map((id, index) =>
          tx
            .update(landingSection)
            .set({ position: index + 1 })
            .where(eq(landingSection.id, id)),
        ),
      )
    })
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Failed to reorder landing sections" }
  }

  revalidateTag("landing-sections", "max")
  revalidatePath("/admin/landing-sections")
  revalidatePath("/")

  return { success: true as const }
}
