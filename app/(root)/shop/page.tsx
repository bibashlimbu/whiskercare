import { Suspense } from "react"
import type { Metadata } from "next"
import { getFilteredProducts } from "@/db/query/products"
import { getBrands } from "@/db/query/brands"
import { getAllCategoriesFlat } from "@/db/query/category"
import { ProductListing } from "@/components/root/product-listing"

export const metadata: Metadata = {
  title: "Shop Pet Products — WhiskerCare Hub",
  description:
    "Browse our full range of pet food, treats, toys, accessories, and pharmacy products for dogs, cats, birds, and more.",
}

type Props = {
  searchParams: Promise<{
    brand?: string
    minPrice?: string
    maxPrice?: string
    tags?: string
    stockStatus?: string
    minRating?: string
    sort?: string
    page?: string
    category?: string
  }>
}

async function ShopContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams

  const brands = await getBrands()
  const activeBrands = brands.filter((b) => b.isActive)

  const categories = (await getAllCategoriesFlat()).filter((c) => c.isActive)

  const stockStatus = sp.stockStatus === "in_stock" || sp.stockStatus === "out_of_stock" ? sp.stockStatus : undefined
  const minRatingRaw = sp.minRating ? Number(sp.minRating) : NaN
  const minRating = Number.isFinite(minRatingRaw) ? minRatingRaw : undefined

  const result = await getFilteredProducts({
    categorySlug: sp.category || undefined,
    brandId: sp.brand || undefined,
    minPrice: sp.minPrice ? Number(sp.minPrice) : undefined,
    maxPrice: sp.maxPrice ? Number(sp.maxPrice) : undefined,
    tags: sp.tags ? sp.tags.split(",") : undefined,
    stockStatus,
    minRating,
    sort: (sp.sort as "price-asc" | "price-desc" | "newest" | "name-asc" | "name-desc") || undefined,
    page: sp.page ? Number(sp.page) : 1,
    pageSize: 20,
  })

  const filterKey = `${sp.category || ""}-${sp.brand || ""}-${sp.minPrice || ""}-${sp.maxPrice || ""}-${sp.tags || ""}-${stockStatus || ""}-${minRating || ""}-${sp.sort || "newest"}-${sp.page || "1"}`

  const categoryName = sp.category ? categories.find((c) => c.slug === sp.category)?.name ?? null : null

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          {categoryName ?? "All Products"}
        </h1>
      </div>

      <ProductListing
        key={filterKey}
        initialProducts={result.products}
        initialTotal={result.total}
        initialTotalPages={result.totalPages}
        categorySlug={sp.category}
        categoryAsQuery
        brands={activeBrands.map((b) => ({ id: b.id, name: b.name }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
      />
    </>
  )
}

function ShopFallback() {
  return (
    <div>
      <div className="mb-6">
        <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3">
            <div className="aspect-square animate-pulse rounded-lg bg-muted" />
            <div className="h-3 w-16 animate-pulse rounded bg-muted" />
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            <div className="h-4 w-20 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ShopPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Suspense fallback={<ShopFallback />}>
        <ShopContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}