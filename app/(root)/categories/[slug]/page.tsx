import { Suspense } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { getFilteredProducts } from "@/db/query/products"
import { getAllCategoriesFlat } from "@/db/query/category"
import { getBrands } from "@/db/query/brands"
import { ProductListing } from "@/components/root/product-listing"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{
    brand?: string
    minPrice?: string
    maxPrice?: string
    tags?: string
    stockStatus?: string
    minRating?: string
    sort?: string
    page?: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const categories = (await getAllCategoriesFlat()).filter((c) => c.isActive)
  const category = categories.find((c) => c.slug === slug)

  if (!category) {
    return { title: "Category Not Found — WhiskerCare Hub" }
  }

  return {
    title: `${category.name} — Shop Pet Products | WhiskerCare Hub`,
    description: `Browse our range of ${category.name.toLowerCase()} products — food, treats, toys, and accessories for your pet.`,
  }
}

async function CategoryContent({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { slug } = await params
  const sp = await searchParams

  const categories = (await getAllCategoriesFlat()).filter((c) => c.isActive)
  const category = categories.find((c) => c.slug === slug)

  if (!category) {
    notFound()
  }

  const brands = await getBrands()
  const activeBrands = brands.filter((b) => b.isActive)

  const stockStatus = sp.stockStatus === "in_stock" || sp.stockStatus === "out_of_stock" ? sp.stockStatus : undefined
  const minRatingRaw = sp.minRating ? Number(sp.minRating) : NaN
  const minRating = Number.isFinite(minRatingRaw) ? minRatingRaw : undefined

  const result = await getFilteredProducts({
    categorySlug: slug,
    brandId: sp.brand || undefined,
    minPrice: sp.minPrice ? Number(sp.minPrice) : undefined,
    maxPrice: sp.maxPrice ? Number(sp.maxPrice) : undefined,
    tags: sp.tags ? sp.tags.split(",") : undefined,
    stockStatus,
    minRating,
    sort: (sp.sort as "price-asc" | "price-desc" | "newest" | "name-asc") || undefined,
    page: sp.page ? Number(sp.page) : 1,
    pageSize: 20,
  })

  const filterKey = `${slug}-${sp.brand || ""}-${sp.minPrice || ""}-${sp.maxPrice || ""}-${sp.tags || ""}-${stockStatus || ""}-${minRating || ""}-${sp.sort || "newest"}-${sp.page || "1"}`

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          {category.name}
        </h1>
      </div>

      <ProductListing
        key={filterKey}
        initialProducts={result.products}
        initialTotal={result.total}
        initialTotalPages={result.totalPages}
        categorySlug={slug}
        brands={activeBrands.map((b) => ({ id: b.id, name: b.name }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
      />
    </>
  )
}

function CategoryFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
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

export default function CategoryPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Suspense fallback={<CategoryFallback />}>
        <CategoryContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
