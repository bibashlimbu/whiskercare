import { Suspense } from "react"
import type { Metadata } from "next"
import { getFilteredProducts } from "@/db/query/products"
import { SearchResults } from "@/components/root/search-results"

type Props = {
  searchParams: Promise<{
    q?: string
    sort?: string
    page?: string
  }>
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams

  if (!q?.trim()) {
    return { title: "Search — WhiskerCare Hub" }
  }

  return {
    title: `Search results for "${q.trim()}" — WhiskerCare Hub`,
    description: `Browse search results for "${q.trim()}" — pet food, treats, toys, and accessories at WhiskerCare Hub.`,
  }
}

async function SearchContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams
  const query = sp.q?.trim()

  const ALLOWED_SORTS = ["price-asc", "price-desc", "newest", "name-asc", "name-desc"] as const
  const parsedPage = sp.page ? Number(sp.page) : 1
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1
  const sort = (ALLOWED_SORTS as readonly string[]).includes(sp.sort ?? "")
    ? (sp.sort as (typeof ALLOWED_SORTS)[number])
    : undefined

  const result = await getFilteredProducts({
    search: query || undefined,
    sort,
    page,
    pageSize: 20,
  })

  const filterKey = `search-${query || ""}-${sp.sort || "newest"}-${sp.page || "1"}`

  return (
    <SearchResults
      key={filterKey}
      query={query || ""}
      initialProducts={result.products}
      initialTotal={result.total}
      initialTotalPages={result.totalPages}
    />
  )
}

function SearchFallback() {
  return (
    <div>
      <div className="mb-6">
        <div className="h-5 w-64 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 md:gap-6">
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

export default function SearchPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Suspense fallback={<SearchFallback />}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
