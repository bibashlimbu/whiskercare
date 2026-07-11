"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { SlidersHorizontalIcon, XIcon } from "lucide-react"

import { Pagination } from "@/components/ui/pagination"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { cn } from "@/lib/utils"
import { ProductCard } from "./product-card"
import type { ProductRow } from "@/db/query/products"

type ProductListingProps = {
  initialProducts: ProductRow[]
  initialTotal: number
  initialTotalPages: number
  categorySlug?: string
  categoryAsQuery?: boolean
  brands: { id: string; name: string }[]
  categories: { id: string; name: string; slug: string }[]
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Name: A to Z" },
  { value: "name-desc", label: "Name: Z to A" },
]

export function ProductListing({
  initialProducts,
  initialTotal,
  initialTotalPages,
  categorySlug,
  categoryAsQuery,
  brands,
  categories,
}: ProductListingProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Page is derived from URL — source of truth stays on the server
  const page = Number(searchParams.get("page")) || 1

  // Filter state (local for responsive UI, synced with URL on external navigation)
  const [selectedBrand, setSelectedBrand] = useState(searchParams.get("brand") || "")
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "")
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "")
  const [selectedTags, setSelectedTags] = useState<string[]>(
    searchParams.get("tags")?.split(",").filter(Boolean) || [],
  )
  const [selectedStockStatus, setSelectedStockStatus] = useState(
    searchParams.get("stockStatus") || "",
  )
  const [selectedMinRating, setSelectedMinRating] = useState(
    searchParams.get("minRating") || "",
  )
  const [sort, setSort] = useState(searchParams.get("sort") || "newest")

  const hasActiveFilters = selectedBrand || selectedStockStatus || selectedMinRating || minPrice || maxPrice || selectedTags.length > 0 || categorySlug

  const buildUrl = (overrides: Record<string, string>, baseOverride?: string) => {
    const params = new URLSearchParams()
    const brand = overrides.brand ?? selectedBrand
    const mp = overrides.minPrice ?? minPrice
    const mxp = overrides.maxPrice ?? maxPrice
    const t = overrides.tags ?? selectedTags.join(",")
    const ss = overrides.stockStatus ?? selectedStockStatus
    const mr = overrides.minRating ?? selectedMinRating
    const s = overrides.sort ?? sort
    const p = overrides.page ?? String(page)
    const cat = overrides.category ?? (categoryAsQuery ? (categorySlug ?? "") : "")

    if (cat) params.set("category", cat)
    if (brand) params.set("brand", brand)
    if (mp) params.set("minPrice", mp)
    if (mxp) params.set("maxPrice", mxp)
    if (t) params.set("tags", t)
    if (ss) params.set("stockStatus", ss)
    if (mr) params.set("minRating", mr)
    if (s && s !== "newest") params.set("sort", s)
    if (Number(p) > 1) params.set("page", p)

    const qs = params.toString()
    const base = baseOverride ?? (categoryAsQuery ? "/shop" : (categorySlug ? `/categories/${categorySlug}` : "/shop"))
    return `${base}${qs ? `?${qs}` : ""}`
  }

  const applyFilters = (overrides: Record<string, string>) => {
    const url = buildUrl(overrides)
    router.push(url)
  }

  const clearFilters = (base?: string) => {
    setSelectedBrand("")
    setSelectedStockStatus("")
    setSelectedMinRating("")
    setMinPrice("")
    setMaxPrice("")
    setSelectedTags([])
    setSort("newest")
    router.push(buildUrl(categoryAsQuery ? { category: "" } : {}, base))
  }

  const handleCategoryClick = (slug: string) => {
    if (categoryAsQuery) {
      router.push(buildUrl({ category: slug }))
    } else {
      router.push(buildUrl({}, `/categories/${slug}`))
    }
  }

  const toggleTag = (tag: string) => {
    const next = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag]
    setSelectedTags(next)
    applyFilters({ tags: next.join(","), page: "1" })
  }

  const handleSortChange = (value: string) => {
    setSort(value)
    applyFilters({ sort: value, page: "1" })
  }

  const goToPage = (p: number) => {
    applyFilters({ page: String(p) })
  }

  const filterContent = (
    <div className="flex flex-col gap-6">
      {/* Accordion: Category, Brand, Stock status, Rating */}
      <Accordion type="multiple">
        <AccordionItem value="category">
          <AccordionTrigger className="text-sm font-medium">Category</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-1">
              {categorySlug && (
                <button
                  type="button"
                  onClick={() => clearFilters("/shop")}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-primary transition-colors hover:bg-muted/50"
                >
                  All products
                </button>
              )}
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat.slug)}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted/50",
                    categorySlug === cat.slug
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="brand">
          <AccordionTrigger className="text-sm font-medium">Brand</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-1">
              {brands.map((brand) => (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => {
                    setSelectedBrand(selectedBrand === brand.id ? "" : brand.id)
                    applyFilters({ brand: selectedBrand === brand.id ? "" : brand.id, page: "1" })
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted/50",
                    selectedBrand === brand.id
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {brand.name}
                </button>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="stock-status">
          <AccordionTrigger className="text-sm font-medium">Stock status</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-1">
              {[
                { value: "", label: "All" },
                { value: "in_stock", label: "In Stock" },
                { value: "out_of_stock", label: "Out of Stock" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setSelectedStockStatus(opt.value)
                    applyFilters({ stockStatus: opt.value, page: "1" })
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted/50",
                    selectedStockStatus === opt.value
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="rating">
          <AccordionTrigger className="text-sm font-medium">Rating</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-1">
              {[
                { value: "", label: "Any rating" },
                { value: "4", label: "4★ & above" },
                { value: "3", label: "3★ & above" },
                { value: "2", label: "2★ & above" },
                { value: "1", label: "1★ & above" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setSelectedMinRating(opt.value)
                    applyFilters({ minRating: opt.value, page: "1" })
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted/50",
                    selectedMinRating === opt.value
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Price range */}
      <div>
        <h4 className="mb-2 text-sm font-medium text-foreground">Price range</h4>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="h-9 text-sm"
          />
          <span className="text-muted-foreground">-</span>
          <Input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="h-9 text-sm"
          />
        </div>
        <Button
          size="sm"
          variant="outline"
          className="mt-2 w-full"
          onClick={() => applyFilters({ page: "1" })}
        >
          Apply price
        </Button>
      </div>

      {/* Tags */}
      <div>
        <h4 className="mb-2 text-sm font-medium text-foreground">Tags</h4>
        <div className="flex flex-wrap gap-1.5">
          {["Non-Veg", "Veg", "Grain Free", "Prescription", "Puppy", "Adult", "Senior"].map(
            (tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs transition-colors",
                  selectedTags.includes(tag)
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:border-foreground/30",
                )}
              >
                {tag}
              </button>
            ),
          )}
        </div>
      </div>

    </div>
  )

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-24">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Filters</h3>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => clearFilters()}
                className="text-xs text-primary hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          {filterContent}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1">
        {/* Top bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">
              {initialTotal} product{initialTotal !== 1 ? "s" : ""}
            </p>

            {/* Mobile filter trigger */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden">
                  <SlidersHorizontalIcon data-icon="inline-start" />
                  Filters
                  {hasActiveFilters && (
                    <span className="ml-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] text-primary-foreground">
                      {(categorySlug ? 1 : 0) + (selectedBrand ? 1 : 0) + (selectedStockStatus ? 1 : 0) + (selectedMinRating ? 1 : 0) + selectedTags.length}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <div className="mt-4">
                  {filterContent}
                  <div className="mt-6">
                    <SheetClose asChild>
                      <Button className="w-full">Apply filters</Button>
                    </SheetClose>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            {/* Active filter tags */}
            {hasActiveFilters && (
              <div className="hidden flex-wrap gap-1.5 md:flex">
                {categorySlug && (
                  <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {categories.find((c) => c.slug === categorySlug)?.name}
                    <button onClick={() => router.push(buildUrl({ category: "" }, "/shop"))}>
                      <XIcon className="size-3" />
                    </button>
                  </span>
                )}
                {selectedBrand && (
                  <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {brands.find((b) => b.id === selectedBrand)?.name}
                    <button onClick={() => { setSelectedBrand(""); applyFilters({ brand: "", page: "1" }) }}>
                      <XIcon className="size-3" />
                    </button>
                  </span>
                )}
                {selectedStockStatus && (
                  <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {selectedStockStatus === "in_stock" ? "In Stock" : "Out of Stock"}
                    <button onClick={() => { setSelectedStockStatus(""); applyFilters({ stockStatus: "", page: "1" }) }}>
                      <XIcon className="size-3" />
                    </button>
                  </span>
                )}
                {selectedMinRating && (
                  <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {selectedMinRating}★ & above
                    <button onClick={() => { setSelectedMinRating(""); applyFilters({ minRating: "", page: "1" }) }}>
                      <XIcon className="size-3" />
                    </button>
                  </span>
                )}
                {selectedTags.map((tag) => (
                  <span key={tag} className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {tag}
                    <button onClick={() => toggleTag(tag)}>
                      <XIcon className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Sort */}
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

        {/* Product grid */}
        {initialProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-lg font-medium text-foreground">No products found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your filters or search for something else.
            </p>
            {hasActiveFilters && (
              <Button variant="outline" className="mt-4" onClick={() => clearFilters()}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {initialProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <Pagination page={page} totalPages={initialTotalPages} onPageChange={goToPage} className="mt-8" />
      </div>
    </div>
  )
}
