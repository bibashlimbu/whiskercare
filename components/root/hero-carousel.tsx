"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import useEmblaCarousel from "embla-carousel-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { HeroCarouselSettings } from "@/types"

type HeroCarouselProps = {
  slides?: {
    status: "published" | "draft" | "scheduled"
    publishAt: string | null
    title: string
    subtitle: string
    eyebrow: string
    ctaLabel: string
    imageDesktop: string
    imageMobile: string
    href: string
  }[]
  settings?: HeroCarouselSettings
}

type CarouselSlide = NonNullable<HeroCarouselProps["slides"]>[number]

export default function HeroCarousel({
  slides = [],
  settings = {
    autoplay: true,
    loop: true,
    showArrows: true,
    showDots: true,
    intervalMs: 5000,
  },
}: HeroCarouselProps) {
  const [now, setNow] = useState(() => Date.now())
  const visibleSlides = useMemo(() => {
    return slides.filter((slide) => {
      if (slide.status === "published") return true
      if (slide.status !== "scheduled" || !slide.publishAt) return false
      return new Date(slide.publishAt).getTime() <= now
    })
  }, [slides, now])

  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: settings.loop })
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!emblaApi) return

    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap())
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)

    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi || !settings.autoplay || isPaused) return

    intervalRef.current = setInterval(() => {
      emblaApi.scrollNext()
    }, settings.intervalMs)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [emblaApi, settings.autoplay, settings.intervalMs, isPaused])

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now())
    }, 30000)

    return () => clearInterval(timer)
  }, [])

  const hasOverlayContent = (slide: CarouselSlide) =>
    Boolean(slide.title.trim() || slide.subtitle.trim() || slide.eyebrow.trim() || slide.ctaLabel.trim())

  return (
    <div className="group relative w-full overflow-hidden bg-background">
      {visibleSlides.length === 0 ? null : (
        <div ref={emblaRef} className="overflow-hidden">
          <div className="flex">
            {visibleSlides.map((slide, index) => (
              <div key={`${slide.href}-${index}`} className="relative min-w-0 shrink-0 grow-0 basis-full">
                <div
                  className="h-[320px] w-full md:h-[420px] lg:h-[620px]"
                  onMouseEnter={() => setIsPaused(true)}
                  onMouseLeave={() => setIsPaused(false)}
                  onFocusCapture={() => setIsPaused(true)}
                  onBlurCapture={() => setIsPaused(false)}
                >
                  <Link href={slide.href} className="block h-full w-full">
                    <div className="relative h-full w-full">
                      <Image
                        src={slide.imageMobile}
                        alt={slide.title}
                        fill
                        className="object-cover lg:hidden"
                        priority={index === 0}
                        sizes="100%"
                      />
                      <Image
                        src={slide.imageDesktop}
                        alt={slide.title}
                        fill
                        className="hidden object-cover lg:block"
                        priority={index === 0}
                        sizes="100%"

                      />
                    </div>
                  </Link>

                  {hasOverlayContent(slide) ? (
                    <>
                      <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/35 to-transparent" />
                      <div className="absolute inset-0 bg-radial-[circle_at_left] from-white/8 to-transparent" />

                      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 lg:p-8">
                        <div className="max-w-xl space-y-4">
                          {slide.eyebrow.trim() ? (
                            <div className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-foreground/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/85 backdrop-blur-sm">
                              {slide.eyebrow}
                            </div>
                          ) : null}

                          {slide.title.trim() || slide.subtitle.trim() ? (
                            <div className="max-w-lg space-y-2 text-primary-foreground">
                              {slide.title.trim() ? (
                                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                                  {slide.title}
                                </h2>
                              ) : null}
                              {slide.subtitle.trim() ? (
                                <p className="max-w-md text-sm leading-6 text-primary-foreground/82 sm:text-base">
                                  {slide.subtitle}
                                </p>
                              ) : null}
                            </div>
                          ) : null}

                          {slide.ctaLabel.trim() ? (
                            <div className="flex items-center gap-3">
                              <Button asChild size="lg" className="shadow-md shadow-foreground/20">
                                <Link href={slide.href}>{slide.ctaLabel}</Link>
                              </Button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {visibleSlides.length > 0 && settings.showArrows ? (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => emblaApi?.scrollPrev()}
            className={cn(
              "absolute left-2 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-foreground/40 text-primary-foreground shadow-sm backdrop-blur-sm transition-all hover:bg-foreground/60 active:scale-95 md:left-4 md:flex",
              "md:opacity-0 md:group-hover:opacity-100"
            )}
            aria-label="Previous slide"
          >
            <ChevronLeftIcon className="size-5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => emblaApi?.scrollNext()}
            className={cn(
              "absolute right-2 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-foreground/40 text-primary-foreground shadow-sm backdrop-blur-sm transition-all hover:bg-foreground/60 active:scale-95 md:right-4 md:flex",
              "md:opacity-0 md:group-hover:opacity-100"
            )}
            aria-label="Next slide"
          >
            <ChevronRightIcon className="size-5" />
          </Button>
        </>
      ) : null}

      {visibleSlides.length > 0 && settings.showDots ? (
        <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center gap-2">
          {visibleSlides.map((slide, index) => (
            <button
              key={`${slide.href}-${index}`}
              type="button"
              onClick={() => emblaApi?.scrollTo(index)}
              className={cn(
                "h-2 rounded-full border border-primary-foreground/20 backdrop-blur transition-all duration-300",
                selectedIndex === index ? "w-8 bg-primary" : "w-2.5 bg-primary-foreground/40 hover:bg-primary-foreground/70"
              )}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
