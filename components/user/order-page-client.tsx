"use client"

import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { PackageIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import type { OrderWithItems } from "@/db/query/orders"

type Props = {
  orders: OrderWithItems[]
  page: number
  totalPages: number
  totalCount: number
}

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Awaiting Payment",
  confirmed: "Confirmed",
  shipped: "Shipped",
  cancelled: "Cancelled",
  completed: "Completed",
}

const STATUS_STYLES: Record<string, string> = {
  pending_payment: "bg-muted text-muted-foreground",
  confirmed: "bg-primary/10 text-primary",
  shipped: "bg-chart-2/10 text-chart-2",
  completed: "bg-chart-4/10 text-chart-4",
  cancelled: "bg-destructive/10 text-destructive",
}

function OrderCard({ order }: { order: OrderWithItems }) {
  const date = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })

  return (
    <Link
      href={`/orders/${order.id}/confirmation`}
      className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">
            Order #{order.orderNumber}
          </p>
          <p className="text-xs text-muted-foreground">{date}</p>
        </div>
        <Badge className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[order.status] ?? "bg-muted text-muted-foreground"}`}>
          {STATUS_LABELS[order.status] ?? order.status}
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

export function OrderPageClient({ orders, page, totalPages, totalCount }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()

  function goToPage(p: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", String(p))
    router.push(`/user/orders?${params.toString()}`)
  }

  if (totalCount === 0) {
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
      <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
    </div>
  )
}
