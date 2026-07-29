import { Suspense } from "react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { findOrderByNumberAndEmail } from "@/db/query/orders"
import { checkRateLimitDb } from "@/db/query/rate-limit"
import { headers } from "next/headers"
import { OrderDetailView } from "@/components/root/order-detail-view"
import { findOrderTrackSchema } from "@/validation/orders"

type Props = {
  params: Promise<{ orderNumber: string }>
  searchParams: Promise<{ email?: string }>
}

const GENERIC_FAILURE =
  "No order found matching those details. Please check your order number and email and try again."

async function OrderTrackContent({ params, searchParams }: Props) {
  const { orderNumber } = await params
  const sp = await searchParams
  const email = sp.email ?? ""

  const parsed = findOrderTrackSchema.safeParse({ email, orderNumber })
  if (!parsed.success) {
    return (
      <div className="text-center">
        <p className="text-sm text-muted-foreground">{GENERIC_FAILURE}</p>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link href="/track-delivery">Try again</Link>
        </Button>
      </div>
    )
  }

  const { email: normalizedEmail, orderNumber: normalizedOrderNumber } = parsed.data

  const h = await headers()
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"

  const [emailAllowed, ipAllowed] = await Promise.all([
    checkRateLimitDb(`orders/track:email:${normalizedEmail}`, 5, 60 * 1000),
    checkRateLimitDb(`orders/track:ip:${ip}`, 5, 60 * 1000),
  ])

  if (!emailAllowed || !ipAllowed) {
    return (
      <div className="text-center">
        <p className="text-sm text-muted-foreground">
          Too many attempts. Please wait a few minutes and try again.
        </p>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link href="/track-delivery">Try again</Link>
        </Button>
      </div>
    )
  }

  const order = await findOrderByNumberAndEmail(normalizedOrderNumber, normalizedEmail)

  if (!order) {
    return (
      <div className="text-center">
        <p className="text-sm text-muted-foreground">{GENERIC_FAILURE}</p>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link href="/track-delivery">Try again</Link>
        </Button>
      </div>
    )
  }

  return (
    <>
      <OrderDetailView order={order} />
      <div className="mt-8 flex flex-col items-center gap-3">
        <Button asChild className="rounded-full">
          <Link href="/">Continue Shopping</Link>
        </Button>
        <Button variant="outline" asChild className="rounded-full">
          <Link href="/track-delivery">Track another order</Link>
        </Button>
      </div>
    </>
  )
}

function OrderTrackFallback() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="h-4 w-64 animate-pulse rounded bg-muted" />
    </div>
  )
}

export default function OrderTrackDetailPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
      <Suspense fallback={<OrderTrackFallback />}>
        <OrderTrackContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
