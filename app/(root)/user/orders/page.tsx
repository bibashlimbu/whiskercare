import { Suspense } from "react"
import { redirect } from "next/navigation"
import { headers } from "next/headers"

import { auth } from "@/lib/auth"
import { getOrdersByUserId } from "@/db/query/orders"
import { OrderPageClient } from "@/components/user/order-page-client"

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function OrderHistoryContent({ searchParams }: PageProps) {
  const sp = await searchParams
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/login?redirect=/user/orders")

  const rawPage = sp.page ? Number(sp.page) : 1
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  const result = await getOrdersByUserId(session.user.id, { page, pageSize: 5 })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">My Orders</h1>
          <p className="text-sm text-muted-foreground">View your order history</p>
        </div>
        {result.total > 0 && (
          <span className="rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
            {result.total} {result.total === 1 ? "order" : "orders"}
          </span>
        )}
      </div>

      <OrderPageClient
        orders={result.orders}
        page={result.page}
        totalPages={result.totalPages}
        totalCount={result.total}
      />
    </div>
  )
}

function OrdersFallback() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  )
}

export default function OrderHistoryPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<OrdersFallback />}>
      <OrderHistoryContent searchParams={searchParams} />
    </Suspense>
  )
}
