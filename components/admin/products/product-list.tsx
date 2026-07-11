"use client"

import { useState } from "react"
import { PackageIcon, SearchIcon, CircleCheckIcon, CircleXIcon } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { ProductRow } from "@/db/query/products"

type ProductListProps = {
  products: ProductRow[]
  selectedId: string | null
  onSelect: (product: ProductRow) => void
}

export function ProductList({ products, selectedId, onSelect }: ProductListProps) {
  const [search, setSearch] = useState("")

  const filtered = search
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.slug.toLowerCase().includes(search.toLowerCase()),
      )
    : products

  return (
    <Card className="h-fit">
      <CardHeader className="border-b border-border">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">All products</CardTitle>
            <p className="text-sm text-muted-foreground">Select a product to edit its details.</p>
          </div>
          <p className="text-sm text-muted-foreground">{products.length} total</p>
        </div>
        <div className="relative mt-2">
          <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="pl-9"
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 p-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm text-muted-foreground">No products found.</p>
            <p className="text-xs text-muted-foreground">
              {search ? "Try a different search term." : "Create your first product to get started."}
            </p>
          </div>
        ) : (
          filtered.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => onSelect(product)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors hover:bg-muted/30",
                selectedId === product.id
                  ? "border-primary/50 bg-muted/50"
                  : "border-transparent",
              )}
            >
              <PackageIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <span
                  className={cn(
                    "block truncate text-sm font-medium",
                    !product.isActive && "text-muted-foreground line-through",
                  )}
                >
                  {product.name}
                </span>
                {product.brandName && (
                  <span className="block text-[11px] text-muted-foreground/60 truncate">
                    {product.brandName}
                  </span>
                )}
              </div>
              {product.isActive ? (
                <CircleCheckIcon className="size-3.5 shrink-0 text-primary" />
              ) : (
                <CircleXIcon className="size-3.5 shrink-0 text-muted-foreground/40" />
              )}
            </button>
          ))
        )}
      </CardContent>
    </Card>
  )
}
