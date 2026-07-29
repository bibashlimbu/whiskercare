import { Suspense } from "react"
import { getOrdersForAdmin } from "@/db/query/orders"
import { OrdersWorkspace } from "@/components/admin/orders/orders-workspace"

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function OrdersContent({ searchParams }: Props) {
  const sp = await searchParams
  const status = typeof sp.status === "string" ? sp.status : undefined
  const paymentMode =
    typeof sp.paymentMode === "string" ? sp.paymentMode : undefined
  const dateFrom = typeof sp.dateFrom === "string" ? sp.dateFrom : undefined
  const dateTo = typeof sp.dateTo === "string" ? sp.dateTo : undefined
  const search = typeof sp.search === "string" ? sp.search : undefined

  const rawPage = sp.page ? Number(sp.page) : 1
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  const result = await getOrdersForAdmin({
    status,
    paymentMode,
    dateFrom,
    dateTo,
    search,
    page,
  })

  return (
    <OrdersWorkspace
      orders={result.orders}
      filters={{ status, paymentMode, dateFrom, dateTo, search }}
      page={result.page}
      totalPages={result.totalPages}
    />
  )
}

export default function OrdersPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<div className="p-8 text-muted-foreground">Loading...</div>}
    >
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  )
}
