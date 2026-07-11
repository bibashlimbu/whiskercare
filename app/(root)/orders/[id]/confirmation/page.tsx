import { Suspense } from "react"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { headers } from "next/headers"
import { CheckCircleIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { getOrderById } from "@/db/query/orders"
import { auth } from "@/lib/auth"

type Props = {
  params: Promise<{ id: string }>
}

async function OrderContent({ params }: { params: Props["params"] }) {
  const { id } = await params
  const order = await getOrderById(id)

  if (!order) {
    notFound()
  }

  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.id !== order.userId) {
    redirect("/")
  }

  const orderDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  return (
    <>
      <div className="flex flex-col items-center text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
          <CheckCircleIcon className="size-8 text-primary" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-foreground">Order Confirmed!</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Thank you for your order. Your order ID is <span className="font-mono text-foreground">{order.id.slice(0, 8)}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          Placed on {orderDate}
        </p>
      </div>

      <Separator className="my-8" />

      <div>
        <h2 className="text-lg font-semibold text-foreground">Order Details</h2>
        <div className="mt-4 space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <div>
                <p className="font-medium text-foreground">{item.productName}</p>
                {item.variantName && (
                  <p className="text-xs text-muted-foreground">{item.variantName}</p>
                )}
                <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
              </div>
              <span className="font-medium text-foreground">
                ₹{Number(item.totalPrice).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Separator className="my-6" />

      <div className="flex items-center justify-between">
        <span className="text-base font-semibold text-foreground">Total</span>
        <span className="text-lg font-bold text-foreground">
          ₹{Number(order.totalAmount).toFixed(2)}
        </span>
      </div>

      {order.shippingAddress && (
        <div className="mt-6">
          <h3 className="text-sm font-medium text-foreground">Shipping Address</h3>
          <p className="mt-1 text-sm text-muted-foreground whitespace-pre-line">
            {order.shippingAddress}
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-col items-center gap-3">
        <Button asChild className="rounded-full">
          <Link href="/">Continue Shopping</Link>
        </Button>
        <Button variant="outline" asChild className="rounded-full">
          <Link href="/user/dashboard/orders">View My Orders</Link>
        </Button>
      </div>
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

export default function OrderConfirmationPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Suspense fallback={<OrderFallback />}>
        <OrderContent params={params} />
      </Suspense>
    </div>
  )
}
