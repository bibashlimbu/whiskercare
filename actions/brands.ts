"use server"

import { randomUUID } from "crypto"
import { and, eq, ne } from "drizzle-orm"
import { revalidatePath, revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { brand } from "@/db/schema"
import { auth } from "@/lib/auth"
import { uploadImage, deleteImageFile } from "@/lib/upload"
import { brandSchema, formatZodError } from "@/validation"

export type BrandInput = {
  name: string
  slug: string
  description?: string | null
  logo?: string | null
  website?: string | null
  isActive?: boolean
  showOnHome?: boolean
}

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

export async function createBrand(input: BrandInput) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = brandSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const existing = await db
    .select({ id: brand.id })
    .from(brand)
    .where(eq(brand.slug, input.slug))
    .limit(1)

  if (existing.length > 0) {
    return { success: false, message: `A brand with the slug "${input.slug}" already exists.` }
  }

  try {
    const [created] = await db
      .insert(brand)
      .values({
        id: randomUUID(),
        name: input.name,
        slug: input.slug,
        description: input.description ?? null,
        logo: input.logo ?? null,
        website: input.website ?? null,
        isActive: input.isActive ?? true,
        showOnHome: input.showOnHome ?? false,
      })
      .returning()

    revalidatePath("/admin/brands")
    revalidateTag("brands", "max")
    return { success: true, brand: created }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to create brand" }
  }
}

export async function updateBrand(id: string, input: Partial<BrandInput>) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = brandSchema.partial().safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  if (input.slug) {
    const existing = await db
      .select({ id: brand.id })
      .from(brand)
      .where(and(eq(brand.slug, input.slug), ne(brand.id, id)))
      .limit(1)

    if (existing.length > 0) {
      return { success: false, message: `A brand with the slug "${input.slug}" already exists.` }
    }
  }

  try {
    if (input.logo !== undefined) {
      const [current] = await db
        .select({ logo: brand.logo })
        .from(brand)
        .where(eq(brand.id, id))
        .limit(1)

      if (current?.logo && current.logo !== input.logo) {
        await deleteImageFile(current.logo)
      }
    }

    const [updated] = await db
      .update(brand)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.slug !== undefined && { slug: input.slug }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.logo !== undefined && { logo: input.logo }),
        ...(input.website !== undefined && { website: input.website }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
        ...(input.showOnHome !== undefined && { showOnHome: input.showOnHome }),
      })
      .where(eq(brand.id, id))
      .returning()

    if (!updated) {
      return { success: false, message: "Brand not found" }
    }

    revalidatePath("/admin/brands")
    revalidateTag("brands", "max")
    return { success: true, brand: updated }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to update brand" }
  }
}

export async function deleteBrand(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [deleted] = await db
      .delete(brand)
      .where(eq(brand.id, id))
      .returning()

    if (!deleted) {
      return { success: false, message: "Brand not found" }
    }

    if (deleted.logo) {
      await deleteImageFile(deleted.logo)
    }

    revalidatePath("/admin/brands")
    revalidateTag("brands", "max")
    return { success: true }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to delete brand" }
  }
}

export async function uploadBrandLogo(
  file: File,
  oldPath: string | null,
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  return uploadImage(file, oldPath, "brands")
}
