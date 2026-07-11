"use client"

import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel"
import { ProductCard } from "@/components/root/product-card"
import type { ProductRow } from "@/db/query/products"

type LandingSectionCarouselProps = {
  products: ProductRow[]
  columns: number
}

const itemBasis: Record<number, string> = {
  3: "lg:basis-1/3",
  4: "lg:basis-1/4",
  5: "lg:basis-1/5",
}

export function LandingSectionCarousel({ products, columns }: LandingSectionCarouselProps) {
  const basis = itemBasis[columns] ?? "lg:basis-1/5"

  return (
    <Carousel opts={{ align: "start" }} className="w-full">
      <CarouselContent className="-ml-4">
        {products.map((product) => (
          <CarouselItem key={product.id} className={`pl-4 basis-1/2 sm:basis-1/3 ${basis}`}>
            <ProductCard product={product} />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  )
}
