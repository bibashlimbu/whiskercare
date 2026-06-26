"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import useEmblaCarousel from "embla-carousel-react"
import { cn } from "@/lib/utils"

interface HeroSlide {
  imageDesktop: string
  imageMobile: string
  href: string
}

const slides: HeroSlide[] = [
  { imageDesktop: "/herobg/herobg-1.webp", imageMobile: "/herobg/herobgmob-1.webp", href: "/shop" },
  { imageDesktop: "/herobg/herobg-2.webp", imageMobile: "/herobg/herobgmob-2.webp", href: "/consult-vet" },
  { imageDesktop: "/herobg/herobg-3.webp", imageMobile: "/herobg/herobgmob-3.webp", href: "/shop/food" },
]

export default function HeroCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, duration: 40 })
  const [current, setCurrent] = useState(0)
  const [count, setCount] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setCurrent(emblaApi.selectedScrollSnap())
    setCount(emblaApi.scrollSnapList().length)
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  useEffect(() => {
    if (!emblaApi) return
    intervalRef.current = setInterval(() => {
      if (!isPaused) emblaApi.scrollNext()
    }, 5000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [emblaApi, isPaused])

  return (
    <div
      className="group relative w-full overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {slides.map((slide, index) => (
            <div key={index} className="relative min-w-0 shrink-0 grow-0 basis-full">
              <Link href={slide.href}>
                <div className="relative h-[260px] w-full md:h-[380px] lg:h-[600px]">
                  <Image
                    src={slide.imageMobile}
                    alt=""
                    fill
                    className="object-cover lg:hidden"
                    priority={index === 0}
                  />
                  <Image
                    src={slide.imageDesktop}
                    alt=""
                    fill
                    className="hidden object-cover lg:block"
                    priority={index === 0}
                  />
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={() => emblaApi?.scrollPrev()}
        className={cn(
          "absolute left-2 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-black/40 p-2 text-white shadow-sm backdrop-blur-sm transition-all hover:bg-black/60 active:scale-95 md:left-4 md:block",
          "md:opacity-0 md:group-hover:opacity-100"
        )}
        aria-label="Previous slide"
      >
        <ChevronLeftIcon className="size-5" />
      </button>
      <button
        onClick={() => emblaApi?.scrollNext()}
        className={cn(
          "absolute right-2 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-black/40 p-2 text-white shadow-sm backdrop-blur-sm transition-all hover:bg-black/60 active:scale-95 md:right-4 md:block",
          "md:opacity-0 md:group-hover:opacity-100"
        )}
        aria-label="Next slide"
      >
        <ChevronRightIcon className="size-5" />
      </button>
    </div>
  )
}
