"use client"

import { useState, useEffect, useRef } from "react"
import { Loader2Icon } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { searchProductsForPicker } from "@/actions/products"

export type ProductPickerItem = {
  id: string
  name: string
  slug: string
  primaryImage: string | null
  brandName: string | null
}

type ProductPickerDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingProductIds: Set<string>
  onSelect: (productId: string) => void
  disabled?: boolean
  title?: string
  description?: string
}

export function ProductPickerDialog({
  open,
  onOpenChange,
  existingProductIds,
  onSelect,
  disabled,
  title = "Select product",
  description = "Search and select a product.",
}: ProductPickerDialogProps) {
  const [items, setItems] = useState<ProductPickerItem[]>([])
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const requestIdRef = useRef(0)

  const loadProducts = async (search: string, pageNum: number, append: boolean) => {
    const requestId = ++requestIdRef.current

    if (append) {
      setLoadingMore(true)
    } else {
      setLoading(true)
    }

    try {
      const result = await searchProductsForPicker({ search: search || undefined, page: pageNum, pageSize: 10 })
      if (result.success && requestId === requestIdRef.current) {
        if (append) {
          setItems((prev) => [...prev, ...result.data.products])
        } else {
          setItems(result.data.products)
        }
        setPage(result.data.page)
        setTotalPages(result.data.totalPages)
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }

  useEffect(() => {
    if (open) {
      setQuery("")
      setItems([])
      setPage(1)
      setTotalPages(1)
      loadProducts("", 1, false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!open) return
    debounceRef.current = setTimeout(() => {
      loadProducts(query, 1, false)
    }, 600)
    return () => clearTimeout(debounceRef.current)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, open])

  const handleLoadMore = () => {
    if (page < totalPages && !loadingMore) {
      loadProducts(query, page + 1, true)
    }
  }

  const hasMore = page < totalPages
  const remaining = (totalPages - page) * 10

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Input
          placeholder="Search products..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <ScrollArea className="max-h-80">
          {loading && items.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No products match your search.
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {items.map((product) => {
                const alreadyAdded = existingProductIds.has(product.id)
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={alreadyAdded || disabled}
                    onClick={() => onSelect(product.id)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <div className="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                      {product.primaryImage ? (
                        <img
                          src={product.primaryImage}
                          alt={product.name}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-muted-foreground/40 text-lg">
                          🐾
                        </div>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium text-foreground">
                        {product.name}
                      </span>
                      {product.brandName && (
                        <span className="truncate text-xs text-muted-foreground">
                          {product.brandName}
                        </span>
                      )}
                    </div>
                    {alreadyAdded && (
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                        Already added
                      </span>
                    )}
                  </button>
                )
              })}
              {hasMore && (
                <Button
                  variant="ghost"
                  className="mt-1 w-full"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? (
                    <>
                      <Loader2Icon className="size-3.5 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    `Load more (${remaining} more)`
                  )}
                </Button>
              )}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
