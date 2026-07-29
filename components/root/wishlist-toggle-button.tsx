"use client"

import { HeartIcon } from "lucide-react"

import { useWishlist } from "@/components/root/wishlist-context"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

type WishlistToggleButtonProps = {
  productId: string
  variantId?: string | null
  className?: string
  variant?: "overlay" | "inline"
}

export function WishlistToggleButton({
  productId,
  variantId,
  className,
  variant = "overlay",
}: WishlistToggleButtonProps) {
  const { isInWishlist, toggleWishlist } = useWishlist()
  const inWishlist = isInWishlist(productId, variantId)

  if (variant === "overlay") {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          toggleWishlist(productId, variantId)
        }}
        className={cn(
          "flex size-9 items-center justify-center rounded-full bg-background/80 shadow-sm backdrop-blur-sm transition-colors hover:bg-background",
          className,
        )}
        aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
      >
        <HeartIcon
          className={cn(
            "size-4 transition-colors",
            inWishlist
              ? "fill-destructive text-destructive"
              : "text-muted-foreground hover:text-destructive",
          )}
        />
      </button>
    )
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={() => toggleWishlist(productId, variantId)}
      className={cn("size-10 rounded-full", className)}
      aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
    >
      <HeartIcon
        className={cn(
          "size-5 transition-colors",
          inWishlist
            ? "fill-destructive text-destructive"
            : "text-muted-foreground",
        )}
      />
    </Button>
  )
}
