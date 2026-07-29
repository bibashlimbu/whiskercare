"use client"

import { WishlistItemCard } from "@/components/user/wishlist-item-card"
import type { WishlistItemWithProduct } from "@/db/query/wishlist"

type Props = {
  items: WishlistItemWithProduct[]
  onRemoved: (productId: string, variantId: string | null) => void
}

export function WishlistGrid({ items, onRemoved }: Props) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => (
        <WishlistItemCard
          key={`${item.productId}-${item.savedVariant?.id ?? "none"}`}
          item={item}
          onRemoved={onRemoved}
        />
      ))}
    </div>
  )
}
