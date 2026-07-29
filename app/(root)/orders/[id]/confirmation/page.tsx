import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { headers } from "next/headers"
import { XCircleIcon, Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CartClearOnOrderReturn } from "@/components/root/cart-clear-on-order-return"
import { OrderDetailView } from "@/components/root/order-detail-view"
import { OrderConfirmationReviews } from "@/components/root/order-confirmation-reviews"
import { getOrderById } from "@/db/query/orders"
import { getUserReviewsForProducts } from "@/db/query/reviews"
import { auth } from "@/lib/auth"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ status?: string }>
}

async function OrderContent({
  params,
  searchParams,
}: {
  params: Props["params"]
  searchParams: Props["searchParams"]
}) {
  const { id } = await params
  const sp = await searchParams
  const order = await getOrderById(id)

  if (!order) {
    notFound()
  }

  const session = await auth.api.getSession({ headers: await headers() })
  const isOwner =
    order.userId === null ||
    (session?.user && session.user.id === order.userId)
  if (!isOwner) {
    notFound()
  }

  const statusHint = sp.status

  const isPaymentFailed =
    order.status === "pending_payment" && statusHint === "failed"

  const isPending =
    order.status === "pending_payment" && !isPaymentFailed

  if (isPaymentFailed) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-destructive/10">
            <XCircleIcon className="size-8 text-destructive" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-foreground">
            Payment Not Completed
          </h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Your payment was not completed. Your order has not been placed and
            you have not been charged.
          </p>
          {order.orderNumber && (
            <p className="mt-2 text-xs text-muted-foreground">
              Reference:{" "}
              <span className="font-mono font-medium text-foreground">
                {order.orderNumber}
              </span>
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-col items-center gap-3">
          <Button asChild className="rounded-full">
            <Link href="/cart">Try Again</Link>
          </Button>
          <Button variant="outline" asChild className="rounded-full">
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (isPending) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-muted">
            <Loader2Icon className="size-8 animate-spin text-muted-foreground" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-foreground">
            Waiting for Payment Confirmation
          </h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            We are still processing your payment. This may take a moment.
          </p>
          {order.orderNumber && (
            <p className="mt-2 text-xs text-muted-foreground">
              Reference:{" "}
              <span className="font-mono font-medium text-foreground">
                {order.orderNumber}
              </span>
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-col items-center gap-3">
          <Button asChild variant="outline" className="rounded-full">
            <Link href={`/orders/${order.id}/confirmation`}>
              Refresh Status
            </Link>
          </Button>
          <Button variant="outline" asChild className="rounded-full">
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    )
  }

  const productIds = [...new Set(order.items.map((item) => item.productId))]
  const existingReviews = session?.user
    ? await getUserReviewsForProducts(session.user.id, productIds)
    : {}

  return (
    <>
      <OrderDetailView order={order} />

      {order.status === "completed" && session?.user && (
        <OrderConfirmationReviews
          items={order.items}
          existingReviews={existingReviews}
        />
      )}

      <CartClearOnOrderReturn
        orderId={order.id}
        sourceCartId={order.sourceCartId}
        orderStatus={order.status}
        paymentMode={order.paymentMode}
      />
    </>
  )
}

function OrderFallback() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="size-16 animate-pulse rounded-full bg-muted" />
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="h-4 w-64 animate-pulse rounded bg-muted" />
    </div>
  )
}

export default function OrderConfirmationPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
      <Suspense fallback={<OrderFallback />}>
        <OrderContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
