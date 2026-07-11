"use server"

import { randomUUID } from "crypto"
import { and, eq, ne } from "drizzle-orm"
import { revalidatePath, revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { product, productCategory, productImage, productVariant } from "@/db/schema"
import { auth } from "@/lib/auth"
import { uploadImage, deleteImageFile } from "@/lib/upload"
import { productSchema, variantSchema, productPickerSearchSchema, formatZodError } from "@/validation"

export type ProductInput = {
  name: string
  slug: string
  currency?: string
  brandId?: string | null
  isActive?: boolean
  isFeatured?: boolean
  tags?: string[]
  categoryIds?: string[]
  description?: string | null
  features?: string | null
  moreInformation?: string | null
}

export type VariantInput = {
  name: string
  shortDescription?: string | null
  sku?: string | null
  price: string
  salePrice?: string | null
  weight?: string | null
  stockQuantity?: number
  sortOrder?: number
  isActive?: boolean
  attributes?: Record<string, string>
}

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

export async function createProduct(input: ProductInput) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = productSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const existing = await db
    .select({ id: product.id })
    .from(product)
    .where(eq(product.slug, input.slug))
    .limit(1)

  if (existing.length > 0) {
    return { success: false, message: `A product with the slug "${input.slug}" already exists.` }
  }

  try {
    const productId = randomUUID()

    await db.insert(product).values({
      id: productId,
      name: input.name,
      slug: input.slug,
      currency: input.currency ?? "INR",
      brandId: input.brandId ?? null,
      isActive: input.isActive ?? true,
      isFeatured: input.isFeatured ?? false,
      tags: input.tags ?? [],
      description: input.description ?? null,
      features: input.features ?? null,
      moreInformation: input.moreInformation ?? null,
    })

    if (input.categoryIds && input.categoryIds.length > 0) {
      await db.insert(productCategory).values(
        input.categoryIds.map((categoryId) => ({
          productId,
          categoryId,
        })),
      )
    }

    revalidatePath("/admin/products")
    revalidateTag("products", "max")

    const [created] = await db.select().from(product).where(eq(product.id, productId)).limit(1)
    return { success: true, product: created }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to create product" }
  }
}

export async function updateProduct(id: string, input: Partial<ProductInput>) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = productSchema.partial().safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  if (input.slug) {
    const existing = await db
      .select({ id: product.id })
      .from(product)
      .where(and(eq(product.slug, input.slug), ne(product.id, id)))
      .limit(1)

    if (existing.length > 0) {
      return { success: false, message: `A product with the slug "${input.slug}" already exists.` }
    }
  }

  try {
    await db
      .update(product)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.slug !== undefined && { slug: input.slug }),
        ...(input.currency !== undefined && { currency: input.currency }),
        ...(input.brandId !== undefined && { brandId: input.brandId }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
        ...(input.isFeatured !== undefined && { isFeatured: input.isFeatured }),
        ...(input.tags !== undefined && { tags: input.tags }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.features !== undefined && { features: input.features }),
        ...(input.moreInformation !== undefined && { moreInformation: input.moreInformation }),
      })
      .where(eq(product.id, id))

    if (input.categoryIds !== undefined) {
      await db.delete(productCategory).where(eq(productCategory.productId, id))

      if (input.categoryIds.length > 0) {
        await db.insert(productCategory).values(
          input.categoryIds.map((categoryId) => ({
            productId: id,
            categoryId,
          })),
        )
      }
    }

    revalidatePath("/admin/products")
    revalidateTag("products", "max")

    const [updated] = await db.select().from(product).where(eq(product.id, id)).limit(1)
    return { success: true, product: updated }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to update product" }
  }
}

export async function deleteProduct(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const images = await db
      .select({ url: productImage.url })
      .from(productImage)
      .where(eq(productImage.productId, id))

    await Promise.all(images.map((img) => deleteImageFile(img.url)))

    await db.delete(productCategory).where(eq(productCategory.productId, id))
    await db.delete(productImage).where(eq(productImage.productId, id))
    await db.delete(productVariant).where(eq(productVariant.productId, id))
    await db.delete(product).where(eq(product.id, id))

    revalidatePath("/admin/products")
    revalidateTag("products", "max")
    return { success: true }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to delete product" }
  }
}

export async function uploadProductImage(file: File, oldPath: string | null) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  return uploadImage(file, oldPath, "products")
}

// --- Variant actions ---

export async function createVariant(productId: string, input: VariantInput) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = variantSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  try {
    const [created] = await db
      .insert(productVariant)
      .values({
        id: randomUUID(),
        productId,
        name: input.name,
        shortDescription: input.shortDescription ?? null,
        sku: input.sku ?? null,
        price: input.price,
        salePrice: input.salePrice ?? null,
        weight: input.weight ?? null,
        stockQuantity: input.stockQuantity ?? 0,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
        attributes: input.attributes ?? {},
      })
      .returning()

    revalidatePath("/admin/products")
    revalidateTag("products", "max")
    return { success: true, variant: created }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to create variant" }
  }
}

export async function updateVariant(id: string, input: Partial<VariantInput>) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = variantSchema.partial().safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  try {
    const [updated] = await db
      .update(productVariant)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.shortDescription !== undefined && { shortDescription: input.shortDescription }),
        ...(input.sku !== undefined && { sku: input.sku }),
        ...(input.price !== undefined && { price: input.price }),
        ...(input.salePrice !== undefined && { salePrice: input.salePrice }),
        ...(input.weight !== undefined && { weight: input.weight }),
        ...(input.stockQuantity !== undefined && { stockQuantity: input.stockQuantity }),
        ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
        ...(input.attributes !== undefined && { attributes: input.attributes }),
      })
      .where(eq(productVariant.id, id))
      .returning()

    if (!updated) {
      return { success: false, message: "Variant not found" }
    }

    revalidatePath("/admin/products")
    revalidateTag("products", "max")
    return { success: true, variant: updated }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to update variant" }
  }
}

export async function deleteVariant(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    await db.delete(productVariant).where(eq(productVariant.id, id))

    revalidatePath("/admin/products")
    revalidateTag("products", "max")
    return { success: true }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to delete variant" }
  }
}

// --- Image actions ---

export async function createProductImage(productId: string, url: string, isPrimary: boolean, alt?: string, variantId?: string | null) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    if (isPrimary) {
      await db
        .update(productImage)
        .set({ isPrimary: false })
        .where(eq(productImage.productId, productId))
    }

    const existing = await db
      .select({ id: productImage.id })
      .from(productImage)
      .where(eq(productImage.productId, productId))
      .orderBy(productImage.createdAt)

    const [created] = await db
      .insert(productImage)
      .values({
        id: randomUUID(),
        productId,
        url,
        alt: alt ?? null,
        variantId: variantId ?? null,
        sortOrder: existing.length,
        isPrimary: isPrimary || existing.length === 0,
      })
      .returning()

    revalidatePath("/admin/products")
    revalidateTag("products", "max")
    return { success: true, image: created }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to create product image" }
  }
}

export async function deleteProductImage(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    const [img] = await db
      .select({ url: productImage.url })
      .from(productImage)
      .where(eq(productImage.id, id))
      .limit(1)

    await db.delete(productImage).where(eq(productImage.id, id))

    if (img) {
      await deleteImageFile(img.url)
    }

    revalidatePath("/admin/products")
    revalidateTag("products", "max")
    return { success: true }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to delete product image" }
  }
}

export async function updateProductImageVariant(imageId: string, variantId: string | null) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  try {
    await db
      .update(productImage)
      .set({ variantId })
      .where(eq(productImage.id, imageId))

    revalidatePath("/admin/products")
    revalidateTag("products", "max")
    return { success: true }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Failed to update image variant" }
  }
}

export type FullProductDetail = {
  id: string
  description: string | null
  features: string | null
  moreInformation: string | null
  variants: {
    id: string
    name: string
    shortDescription: string | null
    sku: string | null
    price: string
    salePrice: string | null
    weight: string | null
    stockQuantity: number
    sortOrder: number
    isActive: boolean
    attributes: Record<string, string>
  }[]
  images: {
    id: string
    url: string
    alt: string | null
    sortOrder: number
    isPrimary: boolean
    variantId: string | null
  }[]
  categories: { id: string; name: string; slug: string }[]
}

export async function getFullProductById(id: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return null

  const { getProductById } = await import("@/db/query/products")
  return getProductById(id)
}

export async function searchProductsForPicker(data: {
  search?: string
  page?: number
  pageSize?: number
}) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return { success: false as const, message: "Unauthorized" }

  const parsed = productPickerSearchSchema.safeParse(data)
  if (!parsed.success) return { success: false as const, message: formatZodError(parsed.error) }

  const { getProductsForPicker } = await import("@/db/query/products")
  const result = await getProductsForPicker(parsed.data)
  return { success: true as const, data: result }
}
