"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { ShoppingCartIcon, Trash2Icon, ImageIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ConfirmDialog } from "@/components/admin/confirm-delete-dialog"
import { removeFromWishlist } from "@/actions/wishlist"
import { useCart } from "@/components/root/cart-context"
import type { WishlistItemWithProduct } from "@/db/query/wishlist"
import Image from "next/image"

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "₹",
  USD: "$",
  NPR: "रु",
  EUR: "€",
  GBP: "£",
}

type Props = {
  item: WishlistItemWithProduct
  onRemoved: (productId: string, variantId: string | null) => void
}

export function WishlistItemCard({ item, onRemoved }: Props) {
  const [isPending, startTransition] = useTransition()
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)
  const { addItem } = useCart()
  const { product, savedVariant } = item
  const currencySymbol = CURRENCY_SYMBOLS[product.currency] ?? product.currency

  const effectiveVariantId = savedVariant?.id ?? product.firstVariantId
  const effectivePrice = savedVariant?.price ?? product.minPrice
  const effectiveSalePrice = savedVariant?.salePrice ?? product.minSalePrice
  const effectiveStock = savedVariant?.stockQuantity ?? 0

  const hasSale =
    effectiveSalePrice !== null &&
    Number(effectiveSalePrice) < Number(effectivePrice)
  const displayPrice = hasSale ? effectiveSalePrice : effectivePrice

  function handleRemove() {
    const variantToRemove = savedVariant?.id ?? null
    startTransition(async () => {
      try {
        await removeFromWishlist(product.id, variantToRemove)
        window.dispatchEvent(new CustomEvent("wishlist-updated"))
        onRemoved(product.id, variantToRemove)
        toast.success("Removed from wishlist")
      } catch {
        toast.error("Failed to remove from wishlist")
      }
    })
  }

  function handleAddToCart() {
    if (!effectiveVariantId) {
      toast.error("This product has no available variants")
      return
    }
    startTransition(async () => {
      try {
        await addItem(product.id, effectiveVariantId, 1)
        toast.success("Added to cart")
      } catch {
        toast.error("Failed to add to cart")
      }
    })
  }

  return (
    <div className="flex gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:shadow-sm">
      <Link
        href={`/products/${product.slug}`}
        className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-32"
      >
        {product.primaryImage ? (
          <Image
            src={product.primaryImage}
            alt={product.name}
            fill
            sizes="128px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/30">
            <ImageIcon className="size-8" />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div>
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 text-sm font-medium text-foreground hover:underline"
          >
            {product.name}
          </Link>
          {product.brandName && (
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {product.brandName}
            </p>
          )}
          <div className="mt-1 flex items-baseline gap-1.5">
            {hasSale ? (
              <>
                <span className="text-base font-bold text-foreground">
                  {currencySymbol}
                  {Number(displayPrice).toFixed(2)}
                </span>
                <span className="text-xs text-muted-foreground line-through">
                  {currencySymbol}
                  {Number(effectivePrice).toFixed(2)}
                </span>
              </>
            ) : (
              <span className="text-base font-bold text-primary">
                {Number(effectivePrice) > 0
                  ? `${currencySymbol}${Number(effectivePrice).toFixed(2)}`
                  : ""}
              </span>
            )}
          </div>
          {savedVariant && (
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">
              {savedVariant.name}
            </p>
          )}
          {!product.isActive && (
            <Badge variant="secondary" className="mt-1 w-fit text-xs">
              Unavailable
            </Badge>
          )}
        </div>

        <div className="mt-2 flex items-center gap-2">
          <Button
            size="sm"
            onClick={handleAddToCart}
            disabled={isPending || !product.isActive}
            className="gap-1.5"
          >
            {isPending ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : (
              <ShoppingCartIcon className="size-3.5" />
            )}
            Add to Cart
          </Button>
          <ConfirmDialog
            open={showRemoveConfirm}
            onOpenChange={setShowRemoveConfirm}
            onConfirm={handleRemove}
            title="Remove from wishlist"
            description="Are you sure you want to remove this item from your wishlist?"
            confirmLabel="Remove"
          >
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowRemoveConfirm(true)}
              disabled={isPending}
              className="gap-1.5 text-destructive hover:text-destructive"
            >
              <Trash2Icon className="size-3.5" />
              Remove
            </Button>
          </ConfirmDialog>
        </div>
      </div>
    </div>
  )
}
