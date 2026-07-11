"use client"

import { ChevronRightIcon, GripVerticalIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { HeroSlideBadge } from "./hero-slide-badge"
import { HeroSlide } from "@/types"

type HeroSlideListProps = {
  slides: HeroSlide[]
  activeSlideId: string
  onSelectSlide: (slideId: string) => void
}

export function HeroSlideList({ slides, activeSlideId, onSelectSlide }: HeroSlideListProps) {
  return (
    <div className="flex flex-col gap-2">
      {slides.map((slide) => {
        const isActive = slide.id === activeSlideId

        return (
          <button
            key={slide.id}
            type="button"
            onClick={() => onSelectSlide(slide.id)}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left transition-colors",
              isActive ? "border-primary bg-primary/5" : "border-border bg-background hover:bg-muted/40"
            )}
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <GripVerticalIcon className="size-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium text-foreground">{slide.title}</p>
                <HeroSlideBadge status={slide.status} />
              </div>
              <p className="truncate text-xs text-muted-foreground">{slide.subtitle}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground sm:flex">
                #{slide.order}
              </div>
              <ChevronRightIcon className="size-4 text-muted-foreground/60" />
            </div>
          </button>
        )
      })}
    </div>
  )
}
