"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Pagination } from "@/components/ui/pagination"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ProductCard } from "./product-card"
import type { ProductRow } from "@/db/query/products"

type SearchResultsProps = {
  query: string
  initialProducts: ProductRow[]
  initialTotal: number
  initialTotalPages: number
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Name: A to Z" },
  { value: "name-desc", label: "Name: Z to A" },
]

export function SearchResults({
  query,
  initialProducts,
  initialTotal,
  initialTotalPages,
}: SearchResultsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const page = Number(searchParams.get("page")) || 1
  const [sort, setSort] = useState(searchParams.get("sort") || "newest")

  const buildUrl = (overrides: Record<string, string>) => {
    const params = new URLSearchParams()
    if (query) params.set("q", query)
    const s = overrides.sort ?? sort
    const p = overrides.page ?? String(page)
    if (s && s !== "newest") params.set("sort", s)
    if (Number(p) > 1) params.set("page", p)
    const qs = params.toString()
    return `/search${qs ? `?${qs}` : ""}`
  }

  const handleSortChange = (value: string) => {
    setSort(value)
    const url = buildUrl({ sort: value, page: "1" })
    router.push(url)
  }

  const goToPage = (p: number) => {
    const url = buildUrl({ page: String(p) })
    router.push(url)
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          {query ? `Search results for "${query}"` : "Search"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {initialTotal} result{initialTotal !== 1 ? "s" : ""}
        </p>
      </div>

      {initialProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-medium text-foreground">
            {query ? `No results found for "${query}"` : "Enter a search term to find products"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {query
              ? "Try checking your spelling or use a different term."
              : "Search for pet food, treats, toys, and more."}
          </p>
          {query && (
            <Button variant="outline" className="mt-4" onClick={() => router.push("/shop")}>
              Browse all products
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between">
            <div />
            <Select value={sort} onValueChange={handleSortChange}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {initialProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <Pagination page={page} totalPages={initialTotalPages} onPageChange={goToPage} className="mt-8" />
        </>
      )}
    </div>
  )
}
