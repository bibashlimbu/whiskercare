import { Suspense } from "react"
import { headers } from "next/headers"
import HeroCarousel from "@/components/root/hero-carousel"
import { CategorySection } from "@/components/root/category-section"
import { BrandSection } from "@/components/root/brand-section"
import { HotPicksSection } from "@/components/root/hot-picks-section"
import { LandingSectionRows } from "@/components/root/landing-section-rows"
import { LandingSectionCarousel } from "@/components/root/landing-section-carousel"
import { getHeroCarouselPublic } from "@/db/query/hero-carousel"
import { getHomePageCategories } from "@/db/query/category"
import { getHomePageBrands } from "@/db/query/brands"
import { getHotPicksPublic } from "@/db/query/hot-picks"
import { getActiveLandingSections } from "@/db/query/landing-sections"
import { getRecentlyViewed } from "@/db/query/recently-viewed"
import { auth } from "@/lib/auth"

async function HomeContent() {
  const [{ carousel, slides }, categories, brands, hotPicks, landingSections] = await Promise.all([
    getHeroCarouselPublic(),
    getHomePageCategories(),
    getHomePageBrands(),
    getHotPicksPublic(1, 10),
    getActiveLandingSections(),
  ])

  const session = await auth.api.getSession({ headers: await headers() })
  const recent = session?.user?.id
    ? await getRecentlyViewed(session.user.id)
    : []

  return (
    <>
      <HeroCarousel
        slides={slides.length ? slides : undefined}
        settings={carousel ?? undefined}
      />
      {recent.length > 0 && (
        <section>
          <div className="mx-auto max-w-7xl px-4 pt-14 md:pt-16">
            <h2 className="mb-6 text-xl font-bold text-foreground md:text-2xl">
              Recently Viewed
            </h2>
            <LandingSectionCarousel columns={5} products={recent} />
          </div>
        </section>
      )}
      <CategorySection categories={categories} />
      {hotPicks.products.length > 0 && (
        <HotPicksSection
          title={hotPicks.title!}
          products={hotPicks.products}
          hasMore={hotPicks.hasMore}
        />
      )}
      <LandingSectionRows sections={landingSections} />

      <BrandSection brands={brands} />

    </>
  )
}

export default function Home() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-muted" />}>
      <HomeContent />
    </Suspense>
  )
}
