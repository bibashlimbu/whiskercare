import { Suspense } from "react"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import Link from "next/link"
import { PackageIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { auth } from "@/lib/auth"
import { getOrdersByUserId } from "@/db/query/orders"

async function OrderHistoryContent() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user) {
    redirect("/login?redirect=/user/dashboard/orders")
  }

  const orders = await getOrdersByUserId(session.user.id)

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card py-16">
        <PackageIcon className="size-12 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">No orders yet</p>
        <Button variant="outline" asChild className="rounded-full">
          <Link href="/">Start Shopping</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}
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

export default function OrderHistoryPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">My Orders</h1>
        <p className="text-sm text-muted-foreground">View your order history</p>
      </div>

      <Suspense fallback={<OrdersFallback />}>
        <OrderHistoryContent />
      </Suspense>
    </div>
  )
}

function OrderCard({ order }: { order: Awaited<ReturnType<typeof getOrdersByUserId>>[number] }) {
  const date = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })

  const statusStyles: Record<string, string> = {
    confirmed: "bg-primary/10 text-primary",
    shipped: "bg-blue-500/10 text-blue-600",
    delivered: "bg-green-500/10 text-green-600",
    cancelled: "bg-destructive/10 text-destructive",
  }

  return (
    <Link
      href={`/orders/${order.id}/confirmation`}
      className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">
            Order #{order.id.slice(0, 8)}
          </p>
          <p className="text-xs text-muted-foreground">{date}</p>
        </div>
        <Badge className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyles[order.status] ?? "bg-muted text-muted-foreground"}`}>
          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </Badge>
      </div>

      <div className="mt-3 space-y-1">
        {order.items.slice(0, 3).map((item) => (
          <p key={item.id} className="text-sm text-muted-foreground line-clamp-1">
            {item.productName}{item.variantName ? ` — ${item.variantName}` : ""} × {item.quantity}
          </p>
        ))}
        {order.items.length > 3 && (
          <p className="text-xs text-muted-foreground">+{order.items.length - 3} more items</p>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <span className="text-sm text-muted-foreground">
          {order.items.length} item{order.items.length !== 1 ? "s" : ""}
        </span>
        <span className="text-sm font-semibold text-foreground">
          ₹{Number(order.totalAmount).toFixed(2)}
        </span>
      </div>
    </Link>
  )
}
