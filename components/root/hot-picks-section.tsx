"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRightIcon, Loader2Icon } from "lucide-react"

import { ProductCard } from "@/components/root/product-card"
import { Button } from "@/components/ui/button"
import { getHotPicksPage } from "@/actions/hot-picks"
import type { HotPickProduct } from "@/db/query/hot-picks"
import { toast } from "sonner"

type HotPicksSectionProps = {
  title: string
  products: HotPickProduct[]
  hasMore: boolean
}

export function HotPicksSection({ title, products: initialProducts, hasMore: initialHasMore }: HotPicksSectionProps) {
  const [items, setItems] = useState<HotPickProduct[]>(initialProducts)
  const [page, setPage] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(initialHasMore)

  if (items.length === 0) return null

  const handleViewMore = async () => {
    setLoadingMore(true)
    try {
      const result = await getHotPicksPage({ page: page + 1, pageSize: 10 })
      if (result.success) {
        setItems((prev) => [...prev, ...result.products])
        setPage(result.page)
        setHasMore(result.hasMore)
      } else {
        toast.error(result.message || "Could not load more hot picks")
      }
    } catch {
      toast.error("Could not load more hot picks")
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 pt-14 md:pt-16">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-foreground md:text-2xl">
            {title}
          </h2>
          <Link
            href="/shop"
            className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary/80"
          >
            View all
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {hasMore && (
          <div className="flex justify-center pt-8">
            <Button onClick={handleViewMore} disabled={loadingMore}>
              {loadingMore && <Loader2Icon className="size-4 animate-spin" />}
              View more
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
