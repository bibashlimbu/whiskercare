"use client"

import { useState, useEffect } from "react"

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel"
import { Badge } from "@/components/ui/badge"
import { Lens } from "@/components/ui/lens"
import { cn } from "@/lib/utils"
import { WishlistToggleButton } from "@/components/root/wishlist-toggle-button"

type ProductImage = {
  id: string
  url: string
  alt: string | null
  sortOrder: number
  isPrimary: boolean
  variantId?: string | null
}

type ProductImageGalleryProps = {
  images: ProductImage[]
  productName: string
  productId: string
  selectedVariantId?: string | null
  hasSale: boolean
  discountPercent: number
}

export function ProductImageGallery({ images, productName, productId, selectedVariantId, hasSale, discountPercent }: ProductImageGalleryProps) {
  const [api, setApi] = useState<CarouselApi | null>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)

  useEffect(() => {
    if (!api) return
    const handler = () => setSelectedIndex(api.selectedScrollSnap())
    api.on("select", handler)
    return () => { api.off("select", handler) }
  }, [api])

  if (images.length === 0) {
    return (
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <div className="flex size-full items-center justify-center text-6xl text-muted-foreground/30">
          🐾
        </div>
      </div>
    )
  }

  const sorted = images.slice().sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <WishlistToggleButton
          productId={productId}
          variantId={selectedVariantId}
          variant="overlay"
          className="absolute right-3 top-3 z-10"
        />
        <Carousel setApi={setApi} opts={{ loop: false }}>
          <CarouselContent>
            {sorted.map((img) => (
              <CarouselItem key={img.id}>
                <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                  <Lens zoomFactor={2} lensSize={180}>
                    <img
                      src={img.url}
                      alt={img.alt ?? productName}
                      className="size-full object-cover"
                    />
                  </Lens>
                  {hasSale && (
                    <Badge className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                      -{discountPercent}%
                    </Badge>
                  )}
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          {images.length > 1 && (
            <>
              <CarouselPrevious className="left-3" />
              <CarouselNext className="right-3" />
            </>
          )}
        </Carousel>
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {sorted.map((img, index) => (
            <button
              key={img.id}
              type="button"
              onClick={() => api?.scrollTo(index)}
              className={cn(
                "size-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors",
                index === selectedIndex
                  ? "border-primary"
                  : "border-border hover:border-foreground/30",
              )}
            >
              <img
                src={img.url}
                alt={img.alt ?? productName}
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
