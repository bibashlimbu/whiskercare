"use client"

import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { ProductImageGallery } from "@/components/root/product-image-gallery"
import { ProductDetailClient } from "@/components/root/product-detail-client"

type Image = {
  id: string
  url: string
  alt: string | null
  sortOrder: number
  isPrimary: boolean
  variantId: string | null
}

type Variant = {
  id: string
  name: string
  shortDescription: string | null
  sku: string | null
  price: string
  salePrice: string | null
  weight: string | null
  stockQuantity: number
  sortOrder: number
  isActive: boolean
  attributes: Record<string, string>
}

type ProductPageClientProps = {
  productId: string
  productName: string
  images: Image[]
  variants: Variant[]
  currency: string
  brandName: string | null
  tags: string[]
  hasSale: boolean
  discountPercent: number
  description: string | null
  features: string | null
  moreInformation: string | null
  reviewSummary: { count: number; average: number } | null
}

export function ProductPageClient({
  productId,
  productName,
  images,
  variants,
  currency,
  brandName,
  tags,
  hasSale,
  discountPercent,
  description,
  features,
  moreInformation,
  reviewSummary,
}: ProductPageClientProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants.length > 0 ? variants[0].id : null,
  )

  const filteredImages = images.filter(
    (img) => img.variantId === null || img.variantId === selectedVariantId,
  )

  const displayImages = filteredImages.length > 0 ? filteredImages : images.filter((img) => img.variantId === null)

  return (
    <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <ProductImageGallery
          images={displayImages}
          productName={productName}
          productId={productId}
          selectedVariantId={selectedVariantId}
          hasSale={hasSale}
          discountPercent={discountPercent}
        />

      <div className="flex flex-col gap-5">
        {brandName && (
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {brandName}
          </p>
        )}

        <h1 className="text-2xl font-bold text-foreground md:text-3xl">
          {productName}
        </h1>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="rounded-full">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        <ProductDetailClient
          productId={productId}
          variants={variants}
          currency={currency}
          onVariantChange={setSelectedVariantId}
          productDescription={description}
          productFeatures={features}
          productMoreInformation={moreInformation}
          reviewSummary={reviewSummary}
        />
      </div>
    </div>
  )
}
