import { desc, eq, asc } from "drizzle-orm"

import { db } from "@/db"
import { heroCarousel, heroCarouselSlide } from "@/db/schema"

export type HeroCarouselManagerSlide = {
  id: string
  title: string
  subtitle: string
  status: "published" | "draft" | "scheduled"
  publishAt: string | null
  order: number
  href: string
  desktopImage: string
  mobileImage: string
  eyebrow: string
  ctaLabel: string
}

export type HeroCarouselPublicSlide = {
  status: "published" | "draft" | "scheduled"
  publishAt: string | null
  title: string
  subtitle: string
  eyebrow: string
  ctaLabel: string
  imageDesktop: string
  imageMobile: string
  href: string
}

export type HeroCarouselManager = {
  id: string
  name: string
  isActive: boolean
  autoplay: boolean
  loop: boolean
  showArrows: boolean
  showDots: boolean
  intervalMs: number
}

export async function getHeroCarouselManager() {
  const [carousel] = await db
    .select()
    .from(heroCarousel)
    .where(eq(heroCarousel.isActive, true))
    .limit(1)

  if (!carousel) {
    return { carousel: null, slides: [] as HeroCarouselManagerSlide[] }
  }

  const slides = await db
    .select()
    .from(heroCarouselSlide)
    .where(eq(heroCarouselSlide.carouselId, carousel.id))
    .orderBy(asc(heroCarouselSlide.sortOrder), desc(heroCarouselSlide.createdAt))

  const now = new Date()

  return {
    carousel: {
      id: carousel.id,
      name: carousel.name,
      isActive: carousel.isActive,
      autoplay: carousel.autoplay,
      loop: carousel.loop,
      showArrows: carousel.showArrows,
      showDots: carousel.showDots,
      intervalMs: carousel.intervalMs,
    } satisfies HeroCarouselManager,
    slides: slides.map((slide) => ({
      id: slide.id,
      title: slide.title,
      subtitle: slide.subtitle,
      status:
        slide.status === "scheduled" && slide.publishAt && slide.publishAt <= now
          ? "published"
          : (slide.status as HeroCarouselManagerSlide["status"]),
      publishAt: slide.publishAt ? slide.publishAt.toISOString() : null,
      order: slide.sortOrder,
      href: slide.href,
      desktopImage: slide.desktopImage,
      mobileImage: slide.mobileImage,
      eyebrow: slide.eyebrow,
      ctaLabel: slide.ctaLabel,
    })),
  }
}

export async function getHeroCarouselSlides() {
  const [carousel] = await db
    .select()
    .from(heroCarousel)
    .where(eq(heroCarousel.isActive, true))
    .limit(1)

  if (!carousel) {
    return [] as HeroCarouselPublicSlide[]
  }

  const slides = await db
    .select()
    .from(heroCarouselSlide)
    .where(eq(heroCarouselSlide.carouselId, carousel.id))
    .orderBy(asc(heroCarouselSlide.sortOrder), desc(heroCarouselSlide.createdAt))

  return slides
    .filter((slide) => {
      if (!slide.isVisible) return false
      if (slide.status === "published") return true
      if (slide.status !== "scheduled" || !slide.publishAt) return false
      return slide.publishAt <= new Date()
    })
    .map((slide) => ({
      status:
        slide.status === "scheduled" && slide.publishAt && slide.publishAt <= new Date()
          ? "published"
          : (slide.status as HeroCarouselPublicSlide["status"]),
      publishAt: slide.publishAt ? slide.publishAt.toISOString() : null,
      title: slide.title,
      subtitle: slide.subtitle,
      eyebrow: slide.eyebrow,
      ctaLabel: slide.ctaLabel,
      imageDesktop: slide.desktopImage,
      imageMobile: slide.mobileImage,
      href: slide.href,
    }))
}

export async function getHeroCarouselPublic() {
  const [carousel] = await db
    .select()
    .from(heroCarousel)
    .where(eq(heroCarousel.isActive, true))
    .limit(1)

  if (!carousel) {
    return {
      carousel: null,
      slides: [] as HeroCarouselPublicSlide[],
    }
  }

  const slides = await db
    .select()
    .from(heroCarouselSlide)
    .where(eq(heroCarouselSlide.carouselId, carousel.id))
    .orderBy(asc(heroCarouselSlide.sortOrder), desc(heroCarouselSlide.createdAt))

  const now = new Date()

  return {
    carousel: {
      autoplay: carousel.autoplay,
      loop: carousel.loop,
      showArrows: carousel.showArrows,
      showDots: carousel.showDots,
      intervalMs: carousel.intervalMs,
    },
    slides: slides
      .filter((slide) => {
        if (!slide.isVisible) return false
        if (slide.status === "published") return true
        if (slide.status !== "scheduled" || !slide.publishAt) return false
        return slide.publishAt <= now
      })
      .map((slide) => ({
        status:
          slide.status === "scheduled" && slide.publishAt && slide.publishAt <= now
            ? "published"
            : (slide.status as HeroCarouselPublicSlide["status"]),
        publishAt: slide.publishAt ? slide.publishAt.toISOString() : null,
        title: slide.title,
        subtitle: slide.subtitle,
        eyebrow: slide.eyebrow,
        ctaLabel: slide.ctaLabel,
        imageDesktop: slide.desktopImage,
        imageMobile: slide.mobileImage,
        href: slide.href,
      })),
  }
}
