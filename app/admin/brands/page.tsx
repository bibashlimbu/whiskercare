import { Suspense } from "react"
import { getBrandsManager } from "@/db/query/brands"
import { BrandWorkspace } from "@/components/admin/brands/brand-workspace"

type Props = {
  searchParams: Promise<{ page?: string }>
}

async function BrandsContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams
  const raw = sp.page ? Number(sp.page) : 1
  const page = Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1

  const result = await getBrandsManager({ page, pageSize: 10 })

  return (
    <BrandWorkspace
      brands={result.brands}
      page={result.page}
      totalPages={result.totalPages}
      total={result.total}
    />
  )
}

export default function BrandsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground">Loading...</div>}>
      <BrandsContent searchParams={searchParams} />
    </Suspense>
  )
}
