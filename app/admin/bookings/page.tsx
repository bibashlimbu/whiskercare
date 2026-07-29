import { Suspense } from "react"
import { getBookingsForAdmin } from "@/db/query/bookings"
import { getProviders } from "@/db/query/services"
import { BookingsWorkspace } from "@/components/admin/bookings/bookings-workspace"

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function BookingsContent({ searchParams }: Props) {
  const sp = await searchParams
  const providerId =
    typeof sp.providerId === "string" ? sp.providerId : undefined
  const status = typeof sp.status === "string" ? sp.status : undefined
  const dateFrom = typeof sp.dateFrom === "string" ? sp.dateFrom : undefined
  const dateTo = typeof sp.dateTo === "string" ? sp.dateTo : undefined

  const rawPage = sp.page ? Number(sp.page) : 1
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  const [result, providers] = await Promise.all([
    getBookingsForAdmin({ providerId, status, dateFrom, dateTo, page }),
    getProviders({ includeInactive: true }),
  ])

  return (
    <BookingsWorkspace
      bookings={result.bookings}
      providers={providers}
      filters={{ providerId, status, dateFrom, dateTo }}
      page={result.page}
      totalPages={result.totalPages}
    />
  )
}

export default function BookingsPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<div className="p-8 text-muted-foreground">Loading...</div>}
    >
      <BookingsContent searchParams={searchParams} />
    </Suspense>
  )
}
