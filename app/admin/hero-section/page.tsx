import { Suspense } from "react"
import { HeroSectionWorkspace } from "@/components/admin/hero-section/hero-section-workspace"
import { getHeroCarouselManager } from "@/db/query/hero-carousel"

async function HeroSectionContent() {
  const { carousel, slides } = await getHeroCarouselManager()

  return (
    <HeroSectionWorkspace
      slides={slides.length ? slides : undefined}
      settings={
        carousel
          ? {
              autoplay: carousel.autoplay,
              loop: carousel.loop,
              showArrows: carousel.showArrows,
              showDots: carousel.showDots,
              intervalMs: carousel.intervalMs,
            }
          : undefined
      }
    />
  )
}

export default function HeroSectionPage() {
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground">Loading...</div>}>
      <HeroSectionContent />
    </Suspense>
  )
}
