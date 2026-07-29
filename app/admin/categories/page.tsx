import { Suspense } from "react"
import { getCategoryTreeManager } from "@/db/query/category"
import { CategoryWorkspace } from "@/components/admin/category/category-workspace"

type Props = {
  searchParams: Promise<{ page?: string }>
}

async function CategoriesContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams
  const raw = sp.page ? Number(sp.page) : 1
  const page = Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1

  const result = await getCategoryTreeManager({ page, pageSize: 10 })

  return (
    <CategoryWorkspace
      tree={result.tree}
      page={result.page}
      totalPages={result.totalPages}
      totalActive={result.totalActive}
      totalAll={result.totalAll}
    />
  )
}

export default function CategoriesPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground">Loading...</div>}>
      <CategoriesContent searchParams={searchParams} />
    </Suspense>
  )
}
