"use server"

import { randomUUID } from "crypto"
import { and, eq, ne } from "drizzle-orm"
import { revalidatePath, revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { category } from "@/db/schema"
import { auth } from "@/lib/auth"
import { uploadImage, deleteImageFile } from "@/lib/upload"
import { categorySchema, formatZodError } from "@/validation"

export type CategoryInput = {
  name: string
  slug: string
  description?: string | null
  image?: string | null
  parentId?: string | null
  sortOrder?: number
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

async function getDescendantIds(parentId: string): Promise<string[]> {
  const children = await db
    .select({ id: category.id })
    .from(category)
    .where(eq(category.parentId, parentId))
  const descendants = [...children.map((c) => c.id)]
  for (const child of children) {
    const grand = await getDescendantIds(child.id)
    descendants.push(...grand)
  }
  return descendants
}

export async function createCategory(input: CategoryInput) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const existing = await db
    .select({ id: category.id })
    .from(category)
    .where(eq(category.slug, input.slug))
    .limit(1)

  if (existing.length > 0) {
    return { success: false, message: `A category with the slug "${input.slug}" already exists.` }
  }

  try {
    const [created] = await db
      .insert(category)
      .values({
        id: randomUUID(),
        name: input.name,
        slug: input.slug,
        description: input.description ?? null,
        image: input.image ?? null,
        parentId: input.parentId ?? null,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
        showOnHome: input.showOnHome ?? false,
      })
      .returning()

    revalidatePath("/admin/categories")
    revalidateTag("categories", "max")
    return { success: true, category: created }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to create category" }
  }
}

export async function updateCategory(id: string, input: Partial<CategoryInput>) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = categorySchema.partial().safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  if (input.parentId !== undefined && input.parentId !== null) {
    if (input.parentId === id) {
      return { success: false, message: "A category cannot be its own parent." }
    }
    const descendantIds = await getDescendantIds(id)
    if (descendantIds.includes(input.parentId)) {
      return { success: false, message: "Cannot set a descendant as the parent — this would create a cycle." }
    }
  }

  if (input.slug) {
    const existing = await db
      .select({ id: category.id })
      .from(category)
      .where(and(eq(category.slug, input.slug), ne(category.id, id)))
      .limit(1)

    if (existing.length > 0) {
      return { success: false, message: `A category with the slug "${input.slug}" already exists.` }
    }
  }

  try {
    let oldImage: string | null | undefined
    if (input.image !== undefined) {
      const [current] = await db
        .select({ image: category.image })
        .from(category)
        .where(eq(category.id, id))
        .limit(1)
      oldImage = current?.image
    }

    const [updated] = await db
      .update(category)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.slug !== undefined && { slug: input.slug }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.image !== undefined && { image: input.image }),
        ...(input.parentId !== undefined && { parentId: input.parentId }),
        ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
        ...(input.showOnHome !== undefined && { showOnHome: input.showOnHome }),
      })
      .where(eq(category.id, id))
      .returning()

    if (!updated) {
      return { success: false, message: "Category not found" }
    }

    if (oldImage && input.image !== undefined && oldImage !== input.image) {
      await deleteImageFile(oldImage)
    }

    revalidatePath("/admin/categories")
    revalidateTag("categories", "max")
    return { success: true, category: updated }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to update category" }
  }
}

export async function deleteCategory(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const children = await db
    .select({ id: category.id })
    .from(category)
    .where(eq(category.parentId, id))
    .limit(1)

  if (children.length > 0) {
    return {
      success: false,
      message: "Cannot delete a category that has subcategories. Remove or reassign children first.",
    }
  }

  try {
    const [deleted] = await db
      .delete(category)
      .where(eq(category.id, id))
      .returning()

    if (!deleted) {
      return { success: false, message: "Category not found" }
    }

    if (deleted.image) {
      await deleteImageFile(deleted.image)
    }

    revalidatePath("/admin/categories")
    revalidateTag("categories", "max")
    return { success: true }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to delete category" }
  }
}

export async function uploadCategoryImage(
  file: File,
  oldPath: string | null,
  subfolder: string,
) {
  return uploadImage(file, oldPath, subfolder)
}
