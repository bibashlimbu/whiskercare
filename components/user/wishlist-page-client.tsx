"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { HeartIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import { WishlistGrid } from "@/components/user/wishlist-grid"
import type { WishlistItemWithProduct } from "@/db/query/wishlist"

type Props = {
  items: WishlistItemWithProduct[]
  page: number
  totalPages: number
  totalCount: number
}

export function WishlistPageClient({ items, page, totalPages, totalCount }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [localItems, setLocalItems] = useState(items)

  useEffect(() => {
    setLocalItems(items)
  }, [items])

  useEffect(() => {
    function handleWishlistUpdated() {
      router.refresh()
    }
    window.addEventListener("wishlist-updated", handleWishlistUpdated)
    return () => window.removeEventListener("wishlist-updated", handleWishlistUpdated)
  }, [router])

  function goToPage(p: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", String(p))
    router.push(`/user/wishlist?${params.toString()}`)
  }

  function handleRemoved(productId: string, variantId: string | null) {
    setLocalItems((prev) => {
      const next = prev.filter(
        (item) =>
          !(item.productId === productId && (item.savedVariant?.id ?? null) === variantId),
      )
      if (next.length === 0 && page > 1) {
        goToPage(page - 1)
      }
      return next
    })
  }

  if (totalCount === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border py-20 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-muted">
          <HeartIcon className="size-8 text-muted-foreground/60" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Your wishlist is empty</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Save your favorite products by tapping the heart icon.
          </p>
        </div>
        <Button asChild>
          <Link href="/shop">Browse products</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <WishlistGrid items={localItems} onRemoved={handleRemoved} />
      <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
    </div>
  )
}
