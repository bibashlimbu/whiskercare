import { Suspense } from "react"
import { getShippingZonesForAdmin, getShippingSettingsForAdmin } from "@/db/query/shipping-zones"
import { ShippingWorkspace } from "@/components/admin/shipping/shipping-workspace"

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function ShippingContent({ searchParams }: Props) {
  const sp = await searchParams

  const rawPage = sp.page ? Number(sp.page) : 1
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  const [result, settings] = await Promise.all([
    getShippingZonesForAdmin({ page }),
    getShippingSettingsForAdmin(),
  ])

  return (
    <ShippingWorkspace
      zones={result.zones.map((z) => ({
        id: z.id,
        name: z.name,
        districts: z.districts,
        rate: z.rate,
        isActive: z.isActive,
      }))}
      settings={{
        defaultRate: settings.defaultRate,
      }}
      page={result.page}
      totalPages={result.totalPages}
    />
  )
}

export default function ShippingPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<div className="p-8 text-muted-foreground">Loading...</div>}
    >
      <ShippingContent searchParams={searchParams} />
    </Suspense>
  )
}
