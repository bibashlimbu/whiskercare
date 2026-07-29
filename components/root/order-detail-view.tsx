import Link from "next/link"
import { CheckCircleIcon, XCircleIcon, Loader2Icon, TruckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { formatCurrency } from "@/lib/format-currency"
import type { OrderWithItems } from "@/db/query/orders"

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_payment: "Awaiting Payment",
  confirmed: "Order Confirmed",
  shipped: "Shipped",
  cancelled: "Cancelled",
  completed: "Completed",
}

const ORDER_REFUND_LABELS: Record<string, string> = {
  pending_manual:
    "A refund is being processed for this order and may take a few business days.",
  processed: "Your refund has been processed.",
  failed:
    "We were unable to process your refund automatically; our team will follow up.",
}

const STATUS_STAGES = [
  { key: "placed", label: "Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "completed", label: "Completed" },
] as const

function statusStageIndex(status: OrderWithItems["status"]): number {
  switch (status) {
    case "completed":
      return 3
    case "shipped":
      return 2
    case "confirmed":
      return 1
    case "pending_payment":
    case "cancelled":
    default:
      return 0
  }
}

function OrderStatusStepper({ order }: { order: OrderWithItems }) {
  if (order.status === "cancelled") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2">
        <div className="flex size-7 items-center justify-center rounded-full bg-destructive/10">
          <XCircleIcon className="size-4 text-destructive" />
        </div>
        <p className="text-xs font-medium text-destructive">
          This order was cancelled
        </p>
      </div>
    )
  }

  const currentStage = statusStageIndex(order.status)

  return (
    <ol className="flex items-center justify-center gap-1.5">
      {STATUS_STAGES.map((stage, i) => {
        const done = i < currentStage
        const active = i === currentStage
        const isLast = i === STATUS_STAGES.length - 1
        return (
          <li key={stage.key} className="flex items-center gap-1.5">
            <div className="flex flex-col items-center gap-1">
              <div
                className={[
                  "flex size-7 items-center justify-center rounded-full border-2 text-xs font-semibold",
                  done
                    ? "border-primary bg-primary text-primary-foreground"
                    : active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-muted text-muted-foreground",
                ].join(" ")}
              >
                {done ? (
                  <CheckCircleIcon className="size-3.5" />
                ) : active && order.status === "pending_payment" ? (
                  <Loader2Icon className="size-3 animate-spin" />
                ) : (
                  i + 1
                )}
              </div>
              <span
                className={[
                  "text-[10px] font-medium leading-none",
                  done || active ? "text-foreground" : "text-muted-foreground",
                ].join(" ")}
              >
                {stage.label}
              </span>
            </div>
            {!isLast && (
              <span
                className={[
                  "h-px w-6 md:w-8",
                  i < currentStage ? "bg-primary" : "bg-border",
                ].join(" ")}
              />
            )}
          </li>
        )
      })}
    </ol>
  )
}

export function OrderDetailView({ order }: { order: OrderWithItems }) {
  const orderDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  const isCancelled = order.status === "cancelled"
  const isPending = order.status === "pending_payment"

  const paymentLabel =
    order.paymentMode === "upfront" ? "Paid online (eSewa)" : "Pay on delivery"

  const refundNote =
    order.refundStatus !== "not_applicable"
      ? ORDER_REFUND_LABELS[order.refundStatus] ?? null
      : null

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* Header — compact, full width */}
      <div className="flex items-center gap-3">
        <div
          className={[
            "flex size-10 shrink-0 items-center justify-center rounded-full sm:size-12",
            isCancelled
              ? "bg-destructive/10"
              : isPending
                ? "bg-muted"
                : "bg-primary/10",
          ].join(" ")}
        >
          {isCancelled ? (
            <XCircleIcon className="size-5 text-destructive sm:size-6" />
          ) : isPending ? (
            <Loader2Icon className="size-5 animate-spin text-muted-foreground sm:size-6" />
          ) : (
            <CheckCircleIcon className="size-5 text-primary sm:size-6" />
          )}
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-foreground sm:text-xl">
            {ORDER_STATUS_LABELS[order.status] ?? order.status}
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Order{" "}
            <span className="font-mono font-medium text-foreground">
              {order.orderNumber}
            </span>{" "}
            · {orderDate}
          </p>
        </div>
      </div>

      {/* Stepper — full width */}
      <OrderStatusStepper order={order} />

      {isPending && (
        <Button asChild variant="outline" className="w-fit rounded-full">
          <Link href={`/orders/${order.id}/confirmation`}>
            Refresh Status
          </Link>
        </Button>
      )}

      <Separator />

      {/* Two-column content */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1fr_320px] items-start">
        {/* Left: items + address + tracking + refund */}
        <div className="space-y-3 sm:space-y-4 min-w-0">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Order Items</h2>
            <div className="mt-2 divide-y divide-border rounded-lg border border-border sm:mt-3">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-sm sm:px-4 sm:py-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {item.productName}
                    </p>
                    {item.variantName && (
                      <p className="text-xs text-muted-foreground truncate">
                        {item.variantName}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Qty: {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium text-foreground">
                    {formatCurrency(Number(item.totalPrice), "INR")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {order.shippingAddress && (
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Shipping Address
              </h3>
              <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                {order.shippingAddress}
              </p>
            </div>
          )}

          {order.trackingNumber && (
            <div className="rounded-lg border border-border bg-muted/50 px-4 py-3">
              <div className="flex items-center gap-2 text-sm">
                <TruckIcon className="size-4 text-muted-foreground" />
                <span className="font-medium text-foreground">
                  Shipping Details
                </span>
              </div>
              {order.carrierName && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Carrier: {order.carrierName}
                </p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                Tracking:{" "}
                <span className="font-mono font-medium text-foreground">
                  {order.trackingNumber}
                </span>
              </p>
            </div>
          )}

          {refundNote && (
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-sm text-muted-foreground">{refundNote}</p>
            </div>
          )}
        </div>

        {/* Right: summary + what's next */}
        <aside className="rounded-xl border border-border bg-card p-3 space-y-3 sm:p-4 sm:space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-foreground">
                {formatCurrency(Number(order.subtotal), "INR")}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Shipping</span>
              <span className="text-foreground">
                {Number(order.shippingCost) === 0
                  ? "Free"
                  : formatCurrency(Number(order.shippingCost), "INR")}
              </span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-sm font-semibold text-foreground">Total</span>
              <span className="text-base font-bold text-foreground">
                {formatCurrency(Number(order.totalAmount), "INR")}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Payment</span>
              <Badge variant={isPending ? "outline" : "secondary"}>
                {paymentLabel}
              </Badge>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">
              What&apos;s next?
            </h2>
            <p className="text-xs text-muted-foreground">
              You can track your order status at any time from your orders page.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <Button asChild size="sm" className="rounded-full">
                <Link href="/shop">Continue Shopping</Link>
              </Button>
              <Button variant="outline" asChild size="sm" className="rounded-full">
                <Link href="/user/orders">View My Orders</Link>
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
