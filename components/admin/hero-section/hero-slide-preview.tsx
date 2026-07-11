"use client"

import Image from "next/image"
import { MonitorIcon, SmartphoneIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import type { HeroSlide, HeroCarouselSettings } from "@/types"

type HeroSlidePreviewProps = {
  slide: HeroSlide
  settings: HeroCarouselSettings
  previewMode: "desktop" | "mobile"
  onPreviewModeChange: (mode: "desktop" | "mobile") => void
}

export function HeroSlidePreview({
  slide,
  settings,
  previewMode,
  onPreviewModeChange,
}: HeroSlidePreviewProps) {
  const isDesktop = previewMode === "desktop"
  const activeImage = isDesktop ? slide.desktopImage : slide.mobileImage
  const hasImage = Boolean(activeImage.trim())

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border">
        <div>
          <CardTitle className="text-base">Live preview</CardTitle>
          <p className="text-sm text-muted-foreground">This mirrors the storefront hero carousel.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant={isDesktop ? "default" : "outline"} size="sm" onClick={() => onPreviewModeChange("desktop")}>
            <MonitorIcon data-icon="inline-start" />
            Desktop
          </Button>
          <Button variant={!isDesktop ? "default" : "outline"} size="sm" onClick={() => onPreviewModeChange("mobile")}>
            <SmartphoneIcon data-icon="inline-start" />
            Mobile
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid gap-0 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="relative min-h-[320px] overflow-hidden bg-muted">
            {hasImage ? (
              <>
                <Image
                  src={activeImage}
                  alt={slide.title || "Hero slide preview"}
                  fill
                  className="object-cover"
                />
                {slide.title.trim() || slide.subtitle.trim() || slide.eyebrow.trim() || slide.ctaLabel.trim() ? (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/45 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <div className="max-w-md rounded-lg border border-background/40 bg-background/75 p-4 backdrop-blur">
                        {slide.eyebrow.trim() ? (
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">{slide.eyebrow}</p>
                        ) : null}
                        {slide.title.trim() ? (
                          <h3 className="mt-1 text-xl font-semibold text-foreground">{slide.title}</h3>
                        ) : null}
                        {slide.subtitle.trim() ? (
                          <p className="mt-2 text-sm text-muted-foreground">{slide.subtitle}</p>
                        ) : null}
                        {slide.ctaLabel.trim() ? (
                          <div className="mt-4">
                            <Button size="sm">{slide.ctaLabel}</Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </>
                ) : null}
              </>
            ) : (
              <div className="flex min-h-[320px] items-center justify-center p-6 text-center">
                <div className="max-w-sm space-y-2">
                  <p className="text-sm font-medium text-foreground">No image selected</p>
                  <p className="text-sm text-muted-foreground">
                    Upload a desktop or mobile image to see the preview here.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 p-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant={settings.autoplay ? "default" : "secondary"}>{settings.autoplay ? "Autoplay on" : "Autoplay off"}</Badge>
              <Badge variant={settings.loop ? "default" : "secondary"}>{settings.loop ? "Loop on" : "Loop off"}</Badge>
              <Badge variant={settings.showArrows ? "default" : "secondary"}>{settings.showArrows ? "Arrows on" : "Arrows off"}</Badge>
              <Badge variant={settings.showDots ? "default" : "secondary"}>{settings.showDots ? "Dots on" : "Dots off"}</Badge>
            </div>
            <div className="relative min-h-[180px] overflow-hidden rounded-lg border border-border bg-muted">
              {hasImage ? (
                <Image
                  src={activeImage}
                  alt={slide.title || "Hero slide preview"}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex h-[180px] items-center justify-center p-4 text-center text-sm text-muted-foreground">
                  No image selected
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Target link</p>
                <p className="truncate text-sm text-foreground">{slide.href}</p>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Desktop image</p>
                  <p className="truncate text-foreground">{slide.desktopImage}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Mobile image</p>
                  <p className="truncate text-foreground">{slide.mobileImage}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
