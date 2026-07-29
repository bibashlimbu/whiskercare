"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { ShoppingBagIcon, MinusIcon, PlusIcon, StarIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useCart } from "@/components/root/cart-context"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { REVIEWS_SECTION_ID } from "@/lib/product-reviews-data"

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "₹",
  USD: "$",
  NPR: "रु",
  EUR: "€",
  GBP: "£",
}

const proseClass =
  "text-sm leading-relaxed text-muted-foreground [&_h2]:mt-1 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-1 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground [&_p]:my-1.5 [&_p]:leading-relaxed [&_p]:text-foreground [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-foreground [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:text-foreground [&_li]:my-0.5 [&_li]:leading-relaxed [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-primary/80 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-foreground [&_pre]:my-2 [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:text-xs [&_hr]:my-3 [&_hr]:border-border [&_strong]:font-semibold [&_strong]:text-foreground [&_em]:italic [&_s]:line-through [&_s]:text-muted-foreground"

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

type ProductDetailClientProps = {
  productId: string
  variants: Variant[]
  currency: string
  onVariantChange?: (variantId: string | null) => void
  productDescription?: string | null
  productFeatures?: string | null
  productMoreInformation?: string | null
  reviewSummary?: { count: number; average: number } | null
}

export function ProductDetailClient({ productId, variants, currency, onVariantChange, productDescription, productFeatures, productMoreInformation, reviewSummary }: ProductDetailClientProps) {
  const router = useRouter()
  const { addItem } = useCart()
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(
    variants.length > 0 ? variants[0] : null,
  )
  const [quantity, setQuantity] = useState(1)
  const processingRef = useRef(false)

  const currencySymbol = CURRENCY_SYMBOLS[currency] ?? currency
  const currentPrice = selectedVariant?.salePrice ?? selectedVariant?.price ?? null
  const maxStock = selectedVariant?.stockQuantity ?? 0
  const showBuyButton = selectedVariant !== null && maxStock > 0

  const handleAddToCart = async () => {
    if (processingRef.current) return
    processingRef.current = true

    if (!selectedVariant) {
      toast.error("Please select a variant")
      processingRef.current = false
      return
    }

    if (maxStock === 0) {
      toast.error("This item is out of stock")
      processingRef.current = false
      return
    }

    try {
      await addItem(productId, selectedVariant.id, quantity)
      toast.success("Added to cart")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add to cart")
    } finally {
      processingRef.current = false
    }
  }

  const handleBuyNow = () => {
    if (processingRef.current) return
    processingRef.current = true

    if (!selectedVariant) {
      toast.error("Please select a variant")
      processingRef.current = false
      return
    }

    if (maxStock === 0) {
      toast.error("This item is out of stock")
      processingRef.current = false
      return
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxStock) {
      toast.error("Invalid quantity")
      processingRef.current = false
      return
    }

    const params = new URLSearchParams({
      mode: "buy-now",
      productId,
      variantId: selectedVariant.id,
      quantity: String(quantity),
    })
    router.push(`/checkout?${params.toString()}`)
    processingRef.current = false
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Rating summary */}
      {(() => {
        if (!reviewSummary || reviewSummary.count === 0) return null
        const { count, average } = reviewSummary
        return (
          <button
            type="button"
            onClick={() => {
              document
                .getElementById(REVIEWS_SECTION_ID)
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }}
            className="flex w-fit items-center gap-2 text-sm"
          >
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }, (_, i) => (
                <StarIcon
                  key={i}
                  className={`size-4 ${i < Math.round(average) ? "fill-primary text-primary" : "fill-muted-foreground/20 text-muted-foreground/20"}`}
                />
              ))}
            </div>
            <span className="font-medium text-foreground">{average.toFixed(1)}</span>
            <span className="text-muted-foreground underline underline-offset-2 hover:text-foreground">
              ({count} ratings)
            </span>
          </button>
        )
      })()}

      {/* Variant selector */}
      {variants.length > 1 && (
        <div>
          <p className="mb-2 text-sm font-medium text-foreground">Size / Pack</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => (
              <button
                key={variant.id}
                type="button"
                onClick={() => {
                  setSelectedVariant(variant)
                  setQuantity(1)
                  onVariantChange?.(variant.id)
                }}
                className={cn(
                  "rounded-lg border px-4 py-2 text-sm transition-colors",
                  selectedVariant?.id === variant.id
                    ? "border-primary bg-primary/10 font-medium text-primary"
                    : "border-border text-foreground hover:border-foreground/30",
                )}
              >
                {variant.name}
                {variant.salePrice ? (
                  <>
                    <br />
                    <span className="text-xs">
                      {currencySymbol}{variant.salePrice}
                      <span className="ml-1 text-muted-foreground line-through">
                        {currencySymbol}{variant.price}
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <br />
                    <span className="text-xs">{currencySymbol}{variant.price}</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selected variant info */}
      {selectedVariant && (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline gap-2">
            {selectedVariant.salePrice ? (
              <>
                <span className="text-2xl font-bold text-foreground">
                  {currencySymbol}{selectedVariant.salePrice}
                </span>
                <span className="text-lg text-muted-foreground line-through">
                  {currencySymbol}{selectedVariant.price}
                </span>
                <Badge className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                  -{Math.round((1 - Number(selectedVariant.salePrice) / Number(selectedVariant.price)) * 100)}%
                </Badge>
              </>
            ) : (
              <span className="text-2xl font-bold text-foreground">
                {currencySymbol}{selectedVariant.price}
              </span>
            )}
          </div>
          {selectedVariant.shortDescription && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {selectedVariant.shortDescription}
            </p>
          )}
          {/* Variant attributes */}
          {selectedVariant.attributes && Object.keys(selectedVariant.attributes).length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {Object.entries(selectedVariant.attributes).map(([key, value]) => (
                <span
                  key={key}
                  className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                >
                  {key}: <span className="ml-0.5 text-foreground">{value}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quantity + Buy Now + Add to cart */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
        <div className="flex items-center self-start rounded-lg border border-border">
          <button
            type="button"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="flex size-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30 sm:size-9"
          >
            <MinusIcon className="size-4" />
          </button>
          <span className="flex w-10 items-center justify-center text-sm font-medium sm:w-9">
            {quantity}
          </span>
          <button
            type="button"
            disabled={!selectedVariant || quantity >= maxStock}
            onClick={() => setQuantity((q) => q + 1)}
            className="flex size-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30 sm:size-9"
          >
            <PlusIcon className="size-4" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <Button
            size="lg"
            className="flex-1 rounded-full py-2"
            disabled={!showBuyButton}
            onClick={handleBuyNow}
          >
            Buy Now
            {currentPrice && ` · ${currencySymbol}${(Number(currentPrice) * quantity).toFixed(2)}`}
          </Button>

          <Button
            size="lg"
            variant="outline"
            className="flex-1 rounded-full py-2"
            disabled={!showBuyButton}
            onClick={handleAddToCart}
          >
            <ShoppingBagIcon data-icon="inline-start" />
            Add to cart
          </Button>
        </div>
      </div>

      {/* Stock info */}
      {maxStock > 0 && maxStock <= 5 && (
        <p className="text-xs text-destructive">
          Only {maxStock} left in stock
        </p>
      )}
      {maxStock === 0 && selectedVariant && (
        <p className="text-xs text-destructive">Out of stock</p>
      )}

      {(productDescription || productFeatures || productMoreInformation) && (
        <div className="border-t border-border pt-5">
          <Accordion type="single" collapsible>
            {productDescription && (
              <AccordionItem value="description">
                <AccordionTrigger className="text-left text-sm font-semibold text-foreground hover:no-underline">
                  Product Details
                </AccordionTrigger>
                <AccordionContent>
                  <div className={proseClass} dangerouslySetInnerHTML={{ __html: productDescription }} />
                </AccordionContent>
              </AccordionItem>
            )}

            {productFeatures && (
              <AccordionItem value="features">
                <AccordionTrigger className="text-left text-sm font-semibold text-foreground hover:no-underline">
                  Key Features
                </AccordionTrigger>
                <AccordionContent>
                  <div className={proseClass} dangerouslySetInnerHTML={{ __html: productFeatures }} />
                </AccordionContent>
              </AccordionItem>
            )}

            {productMoreInformation && (
              <AccordionItem value="moreInformation">
                <AccordionTrigger className="text-left text-sm font-semibold text-foreground hover:no-underline">
                  More Information
                </AccordionTrigger>
                <AccordionContent>
                  <div className={proseClass} dangerouslySetInnerHTML={{ __html: productMoreInformation }} />
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>
        </div>
      )}
    </div>
  )
}
