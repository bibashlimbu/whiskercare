import { Suspense } from "react"
import { HotPicksWorkspace } from "@/components/admin/hot-picks/hot-picks-workspace"
import { getHotPicksManager } from "@/db/query/hot-picks"

type Props = {
  searchParams: Promise<{ page?: string }>
}

async function HotPicksContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams
  const page = sp.page ? Number(sp.page) : 1

  const result = await getHotPicksManager({ page, pageSize: 10 })

  return (
    <HotPicksWorkspace
      picks={result.manual.map((p) => ({
        id: p.hotPickId,
        productId: p.id,
        productName: p.name,
        productSlug: p.slug,
        productImage: p.primaryImage,
        productBrand: p.brandName,
        position: p.position,
        isActive: p.hotPickActive,
        label: p.hotPickLabel ?? null,
      }))}
      autoPicks={result.auto.map((p) => ({
        productId: p.id,
        productName: p.name,
        productSlug: p.slug,
        productImage: p.primaryImage,
        productBrand: p.brandName,
        weeklySold: p.weeklySold,
      }))}
      total={result.total}
      totalPages={result.totalPages}
      label={result.label}
      firstPickId={result.firstPickId}
      allIds={result.allIds}
      allProductIds={result.allProductIds}
    />
  )
}

export default function HotPicksPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground">Loading...</div>}>
      <HotPicksContent searchParams={searchParams} />
    </Suspense>
  )
}
