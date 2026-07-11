"use server"

import { randomUUID } from "crypto"

import { and, desc, eq, ne, or } from "drizzle-orm"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { heroCarousel, heroCarouselSlide } from "@/db/schema"
import { auth } from "@/lib/auth"
import { uploadImage, deleteImageFile } from "@/lib/upload"
import { heroCarouselSlideSchema, heroCarouselSettingsSchema, formatZodError } from "@/validation"

type HeroCarouselDbClient = {
  select: typeof db.select
  insert: typeof db.insert
}

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

export type HeroCarouselSlideInput = {
  title: string
  subtitle: string
  eyebrow: string
  ctaLabel: string
  href: string
  desktopImage: string
  mobileImage: string
  status?: "published" | "draft" | "scheduled"
  publishAt?: string | null
  sortOrder?: number
  isVisible?: boolean
}

export type HeroCarouselSettingsInput = {
  autoplay: boolean
  loop: boolean
  showArrows: boolean
  showDots: boolean
  intervalMs: number
}

async function getOrCreateActiveCarousel(dbClient: HeroCarouselDbClient = db) {
  const [existing] = await dbClient
    .select()
    .from(heroCarousel)
    .where(eq(heroCarousel.isActive, true))
    .limit(1)

  if (existing) return existing

  const [created] = await dbClient
    .insert(heroCarousel)
    .values({
      id: randomUUID(),
      name: "Home page hero",
      isActive: true,
    })
    .onConflictDoNothing()
    .returning()

  if (created) return created

  const [reread] = await dbClient
    .select()
    .from(heroCarousel)
    .where(eq(heroCarousel.isActive, true))
    .limit(1)

  if (reread) return reread

  throw new Error("Unable to create active carousel")
}

export async function createHeroCarouselSlide(input: HeroCarouselSlideInput) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = heroCarouselSlideSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const carousel = await getOrCreateActiveCarousel()

  const currentMax = await db
    .select({ sortOrder: heroCarouselSlide.sortOrder })
    .from(heroCarouselSlide)
    .where(eq(heroCarouselSlide.carouselId, carousel.id))
    .orderBy(desc(heroCarouselSlide.sortOrder))
    .limit(1)

  const nextOrder = input.sortOrder ?? ((currentMax[0]?.sortOrder ?? 0) + 1)

  const [slide] = await db
    .insert(heroCarouselSlide)
    .values({
      id: randomUUID(),
      carouselId: carousel.id,
      title: input.title,
      subtitle: input.subtitle,
      eyebrow: input.eyebrow,
      ctaLabel: input.ctaLabel,
      href: input.href,
      desktopImage: input.desktopImage,
      mobileImage: input.mobileImage,
      status: input.status ?? "draft",
      publishAt: input.publishAt ? new Date(input.publishAt) : null,
      sortOrder: nextOrder,
      isVisible: input.isVisible ?? true,
    })
    .returning()

  revalidatePath("/admin/hero-section")
  revalidatePath("/")

  return { success: true as const, item: slide }
}

export async function updateHeroCarouselSlide(
  slideId: string,
  input: Partial<HeroCarouselSlideInput>
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = heroCarouselSlideSchema.partial().safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const { publishAt, ...rest } = input

  let oldDesktopImage: string | undefined
  let oldMobileImage: string | undefined
  if (rest.desktopImage !== undefined || rest.mobileImage !== undefined) {
    const [current] = await db
      .select({ desktopImage: heroCarouselSlide.desktopImage, mobileImage: heroCarouselSlide.mobileImage })
      .from(heroCarouselSlide)
      .where(eq(heroCarouselSlide.id, slideId))
      .limit(1)

    if (current) {
      oldDesktopImage = current.desktopImage
      oldMobileImage = current.mobileImage
    }
  }

  const [slide] = await db
    .update(heroCarouselSlide)
    .set({
      ...rest,
      publishAt: publishAt === undefined ? undefined : publishAt ? new Date(publishAt) : null,
      updatedAt: new Date(),
    })
    .where(eq(heroCarouselSlide.id, slideId))
    .returning()

  if (slide) {
    if (oldDesktopImage && rest.desktopImage !== undefined && oldDesktopImage !== rest.desktopImage) {
      await deleteImageFile(oldDesktopImage)
    }
    if (oldMobileImage && rest.mobileImage !== undefined && oldMobileImage !== rest.mobileImage) {
      await deleteImageFile(oldMobileImage)
    }
  }

  revalidatePath("/admin/hero-section")
  revalidatePath("/")

  return { success: true as const, item: slide }
}

async function deleteImageIfUnused(url: string, excludeSlideId: string) {
  const [other] = await db
    .select({ id: heroCarouselSlide.id })
    .from(heroCarouselSlide)
    .where(
      and(
        or(
          eq(heroCarouselSlide.desktopImage, url),
          eq(heroCarouselSlide.mobileImage, url),
        ),
        ne(heroCarouselSlide.id, excludeSlideId),
      ),
    )
    .limit(1)

  if (!other) {
    await deleteImageFile(url)
  }
}

export async function deleteHeroCarouselSlide(slideId: string) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const [slide] = await db
    .delete(heroCarouselSlide)
    .where(eq(heroCarouselSlide.id, slideId))
    .returning()

  if (slide) {
    await Promise.all([
      deleteImageIfUnused(slide.desktopImage, slideId),
      slide.desktopImage !== slide.mobileImage
        ? deleteImageIfUnused(slide.mobileImage, slideId)
        : Promise.resolve(),
    ])
  }

  revalidatePath("/admin/hero-section")
  revalidatePath("/")

  return slide
}

export async function reorderHeroCarouselSlides(
  slideIds: string[]
) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = z.array(z.string()).safeParse(slideIds)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  await db.transaction(async (tx) => {
    const carousel = await getOrCreateActiveCarousel(tx)

    const existingSlides = await tx
      .select({ id: heroCarouselSlide.id })
      .from(heroCarouselSlide)
      .where(eq(heroCarouselSlide.carouselId, carousel.id))

    const nextOrder = new Map<string, number>()
    slideIds.forEach((slideId, index) => {
      nextOrder.set(slideId, index + 1)
    })

    const omittedSlides = existingSlides.filter((s) => !slideIds.includes(s.id))
    const omittedStart = slideIds.length + 1
    omittedSlides
      .map((slide, index) => ({ id: slide.id, order: omittedStart + index }))
      .forEach(({ id, order }) => nextOrder.set(id, order))

    await Promise.all(
      Array.from(nextOrder.entries()).map(([slideId, sortOrder]) =>
        tx
          .update(heroCarouselSlide)
          .set({ sortOrder, updatedAt: new Date() })
          .where(and(eq(heroCarouselSlide.id, slideId), eq(heroCarouselSlide.carouselId, carousel.id)))
      )
    )
  })

  revalidatePath("/admin/hero-section")
  revalidatePath("/")

  return { success: true }
}

export async function updateHeroCarouselSettings(input: HeroCarouselSettingsInput) {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = heroCarouselSettingsSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const carousel = await getOrCreateActiveCarousel()

  await db
    .update(heroCarousel)
    .set({
      autoplay: input.autoplay,
      loop: input.loop,
      showArrows: input.showArrows,
      showDots: input.showDots,
      intervalMs: input.intervalMs,
      updatedAt: new Date(),
    })
    .where(eq(heroCarousel.id, carousel.id))

  revalidatePath("/admin/hero-section")
  revalidatePath("/")

  return { success: true }
}

export async function uploadHeroCarouselImage(
  file: File,
  oldPath: string | null,
  subfolder: string,
) {
  return uploadImage(file, oldPath, subfolder)
}
