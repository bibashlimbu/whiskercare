import Link from "next/link"
import { StarIcon, ImageIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { ProductRow } from "@/db/query/products"
import { WishlistToggleButton } from "@/components/root/wishlist-toggle-button"
import Image from "next/image"

type ProductCardProps = {
  product: ProductRow
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "₹",
  USD: "$",
  NPR: "रु",
  EUR: "€",
  GBP: "£",
}

function RatingStars({ rating, count }: { rating: number | null; count: number }) {
  if (rating === null || count === 0) {
    return <span className="text-[11px] text-muted-foreground">No reviews yet</span>
  }

  const value = typeof rating === "number" ? rating : Number(rating)
  const full = Math.floor(value)
  const hasHalf = value - full >= 0.5

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center">
        {Array.from({ length: 5 }).map((_, i) => (
          <StarIcon
            key={i}
            className={
              i < full
                ? "size-3.5 fill-primary text-primary"
                : i === full && hasHalf
                  ? "size-3.5 fill-primary/50 text-primary"
                  : "size-3.5 text-muted-foreground/30"
            }
          />
        ))}
      </div>
      <span className="text-[11px] text-muted-foreground">
        {value.toFixed(1)} ({count})
      </span>
    </div>
  )
}

export function ProductCard({ product }: ProductCardProps) {
  const currencySymbol = CURRENCY_SYMBOLS[product.currency] ?? product.currency
  const hasSale = product.minSalePrice !== null && Number(product.minSalePrice) < Number(product.minPrice)
  const discountPercent = hasSale
    ? Math.round((1 - Number(product.minSalePrice) / Number(product.minPrice)) * 100)
    : 0

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex h-full flex-col rounded-xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden rounded-t-xl bg-muted">
        {product.primaryImage ? (
          <Image
            src={product.primaryImage}
            alt={product.name}
            fill
            sizes="100%"
            className="size-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/30">
            <ImageIcon className="size-10" />
          </div>
        )}
        {hasSale && (
          <Badge className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
            -{discountPercent}%
          </Badge>
        )}
        <span className="absolute right-2 top-2">
          <WishlistToggleButton productId={product.id} />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {product.brandName && (
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {product.brandName}
          </p>
        )}

        <h3 className="line-clamp-2 text-sm font-medium text-foreground leading-snug">
          {product.name}
        </h3>

        <RatingStars rating={product.avgRating} count={product.reviewCount} />

        <div className="mt-auto flex items-baseline gap-1.5 pt-1">
          {hasSale ? (
            <>
              <span className="text-base font-bold text-foreground">
                {currencySymbol}{Number(product.minSalePrice).toFixed(2)}
              </span>
              <span className="text-xs text-muted-foreground line-through">
                {currencySymbol}{Number(product.minPrice).toFixed(2)}
              </span>
            </>
          ) : (
            <span className="text-base font-bold text-primary">
              {Number(product.minPrice) > 0 ? `From ${currencySymbol}${Number(product.minPrice).toFixed(2)}` : ""}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
