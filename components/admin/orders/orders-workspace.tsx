"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { XIcon, EyeIcon, TruckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Pagination } from "@/components/ui/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  getOrderDetailForAdminAction,
  cancelOrder,
  markOrderShipped,
  markOrderCompleted,
  addOrderNote,
} from "@/actions/orders"
import type { AdminOrderRow, AdminOrderDetail } from "@/db/query/orders"
import { formatOrderPaymentMode } from "@/lib/orders/format"
import { formatCurrency } from "@/lib/format-currency"

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Pending Payment",
  confirmed: "Confirmed",
  shipped: "Shipped",
  cancelled: "Cancelled",
  completed: "Completed",
}

const STATUS_VARIANT: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending_payment: "outline",
  confirmed: "default",
  shipped: "default",
  cancelled: "destructive",
  completed: "secondary",
}

const REFUND_VARIANT: Record<string, "destructive" | "default"> = {
  pending_manual: "destructive",
  processed: "default",
  failed: "destructive",
}

const PAYMENT_MODE_LABELS: Record<string, string> = {
  upfront: "Pay online (eSewa)",
  pay_on_delivery: "Pay on delivery",
}

type Props = {
  orders: AdminOrderRow[]
  filters: {
    status?: string
    paymentMode?: string
    dateFrom?: string
    dateTo?: string
    search?: string
  }
  page: number
  totalPages: number
}

export function OrdersWorkspace({
  orders,
  filters,
  page,
  totalPages,
}: Props) {
  const router = useRouter()

  const [detailOrder, setDetailOrder] = useState<AdminOrderDetail | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<AdminOrderDetail | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const [shipTarget, setShipTarget] = useState<AdminOrderDetail | null>(null)
  const [shipCarrier, setShipCarrier] = useState("")
  const [shipTracking, setShipTracking] = useState("")
  const [isShipping, setIsShipping] = useState(false)

  const [noteText, setNoteText] = useState("")
  const [isAddingNote, setIsAddingNote] = useState(false)

  const pendingManualCount = orders.filter(
    (o) => o.refundStatus === "pending_manual",
  ).length

  const stuckPendingCount = orders.filter((o) => o.isStuckPending).length

  const updateFilters = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams()
    const merged = { ...filters, page: String(page), ...updates }
    if (!("page" in updates)) merged.page = "1"
    for (const [k, v] of Object.entries(merged)) {
      if (v) params.set(k, v)
    }
    router.push(`/admin/orders?${params.toString()}`)
  }

  const goToPage = (p: number) => updateFilters({ page: String(p) })

  const handleToday = () => {
    const today = new Date().toISOString().split("T")[0]
    if (today) {
      updateFilters({ dateFrom: today, dateTo: today })
    }
  }

  const handleClear = () => {
    router.push("/admin/orders")
  }

  const handleOpenDetail = async (o: AdminOrderRow) => {
    setIsLoadingDetail(true)
    setDetailOrder(null)
    const detail = await getOrderDetailForAdminAction(o.id)
    setDetailOrder(detail)
    setIsLoadingDetail(false)
  }

  const handleCancel = async () => {
    if (!cancelTarget) return
    setIsCancelling(true)
    const result = await cancelOrder(cancelTarget.id)
    setIsCancelling(false)
    setCancelTarget(null)
    if (result.success) {
      toast.success(result.message)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleShip = async () => {
    if (!shipTarget) return
    setIsShipping(true)
    const result = await markOrderShipped(shipTarget.id, {
      trackingNumber: shipTracking || undefined,
      carrierName: shipCarrier || undefined,
    })
    setIsShipping(false)
    setShipTarget(null)
    setShipCarrier("")
    setShipTracking("")
    if (result.success) {
      toast.success(result.message)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleComplete = async (orderId: string) => {
    const result = await markOrderCompleted(orderId)
    if (result.success) {
      toast.success(result.message)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleAddNote = async () => {
    if (!detailOrder || !noteText.trim()) return
    setIsAddingNote(true)
    const result = await addOrderNote(detailOrder.id, noteText)
    setIsAddingNote(false)
    if (result.success) {
      toast.success(result.message)
      setNoteText("")
      const refreshed = await getOrderDetailForAdminAction(detailOrder.id)
      if (refreshed) setDetailOrder(refreshed)
    } else {
      toast.error(result.message)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Orders
          </h1>
          <p className="text-sm text-muted-foreground">
            View product orders, customer details, and refund status
          </p>
        </div>
      </div>

      {pendingManualCount > 0 && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="text-sm font-medium text-destructive">
            {pendingManualCount} order
            {pendingManualCount !== 1 ? "s" : ""} need manual refund follow-up
          </p>
        </div>
      )}

      {stuckPendingCount > 0 && (
        <div className="rounded-lg border border-muted bg-muted/30 px-4 py-3">
          <p className="text-sm text-muted-foreground">
            {stuckPendingCount} order{stuckPendingCount !== 1 ? "s" : ""} have
            been awaiting payment for over 24 hours (possible abandoned/failed
            payment)
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={filters.status ?? "__all__"}
          onValueChange={(v) =>
            updateFilters({ status: v === "__all__" ? undefined : v })
          }
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All statuses</SelectItem>
            <SelectItem value="pending_payment">Pending Payment</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="shipped">Shipped</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.paymentMode ?? "__all__"}
          onValueChange={(v) =>
            updateFilters({ paymentMode: v === "__all__" ? undefined : v })
          }
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All payment modes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All payment modes</SelectItem>
            <SelectItem value="upfront">Pay online (eSewa)</SelectItem>
            <SelectItem value="pay_on_delivery">Pay on delivery</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            className="w-40"
            value={filters.dateFrom ?? ""}
            onChange={(e) =>
              updateFilters({ dateFrom: e.target.value || undefined })
            }
            placeholder="From"
          />
          <span className="text-muted-foreground">–</span>
          <Input
            type="date"
            className="w-40"
            value={filters.dateTo ?? ""}
            onChange={(e) =>
              updateFilters({ dateTo: e.target.value || undefined })
            }
            placeholder="To"
          />
        </div>

        <Button variant="outline" size="sm" onClick={handleToday}>
          Today
        </Button>

        <Input
          type="text"
          className="w-56"
          value={filters.search ?? ""}
          onChange={(e) =>
            updateFilters({ search: e.target.value || undefined })
          }
          placeholder="Search order #, name, email…"
        />

        {(filters.status ||
          filters.paymentMode ||
          filters.dateFrom ||
          filters.dateTo ||
          filters.search) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="gap-1"
          >
            <XIcon className="size-3" />
            Clear
          </Button>
        )}
      </div>

      {orders.length === 0 ? (
        <p className="text-sm text-muted-foreground">No orders found.</p>
      ) : (
        <div className="rounded-lg border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Order #
                </th>
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Date
                </th>
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Customer
                </th>
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Items
                </th>
                <th className="px-3 py-2 text-right font-medium text-muted-foreground">
                  Total
                </th>
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Status
                </th>
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Payment
                </th>
                <th className="px-3 py-2 text-right font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-3 py-2 font-mono text-xs text-foreground">
                    {o.orderNumber}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                    {new Date(o.createdAt).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-foreground">{o.customerName}</span>
                      <Badge
                        variant={
                          o.customerType === "guest" ? "outline" : "secondary"
                        }
                        className="text-[10px]"
                      >
                        {o.customerType === "guest" ? "Guest" : "Account"}
                      </Badge>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {o.itemCount}
                  </td>
                  <td className="px-3 py-2 text-right font-medium text-foreground">
                    {formatCurrency(Number(o.totalAmount), "INR")}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={STATUS_VARIANT[o.status]}>
                      {STATUS_LABELS[o.status]}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-muted-foreground">
                        {PAYMENT_MODE_LABELS[o.paymentMode] ?? "—"}
                      </span>
                      {o.refundStatus !== "not_applicable" && (
                        <Badge
                          variant={REFUND_VARIANT[o.refundStatus]}
                          className="text-[10px]"
                        >
                          {o.refundStatus === "pending_manual"
                            ? "Refund pending"
                            : o.refundStatus === "processed"
                              ? "Refunded"
                              : "Refund failed"}
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenDetail(o)}
                      >
                        <EyeIcon className="size-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />

      {/* Detail Dialog */}
      <Dialog
        open={!!detailOrder || isLoadingDetail}
        onOpenChange={() => {
          setDetailOrder(null)
          setIsLoadingDetail(false)
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          {isLoadingDetail && (
            <div className="flex items-center justify-center py-8">
              <p className="text-sm text-muted-foreground">Loading…</p>
            </div>
          )}
          {detailOrder && (
            <>
              <DialogHeader>
                <DialogTitle>Order Details</DialogTitle>
                <DialogDescription>
                  {detailOrder.orderNumber}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-3 text-sm">
                <DetailRow
                  label="Order #"
                  value={detailOrder.orderNumber}
                />
                <DetailRow
                  label="Date"
                  value={new Date(detailOrder.createdAt).toLocaleDateString(
                    [],
                    {
                      weekday: "short",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    },
                  )}
                />
                <DetailRow
                  label="Customer"
                  value={`${detailOrder.customerName} (${detailOrder.customerType})`}
                />
                <DetailRow
                  label="Customer Email"
                  value={detailOrder.customerEmail ?? "—"}
                />
                {detailOrder.guestPhone && (
                  <DetailRow
                    label="Customer Phone"
                    value={detailOrder.guestPhone}
                  />
                )}
                <DetailRow
                  label="Status"
                  value={STATUS_LABELS[detailOrder.status]}
                />
                <DetailRow
                  label="Payment Mode"
                  value={formatOrderPaymentMode(detailOrder.paymentMode)}
                />
                {detailOrder.transactionRef && (
                  <DetailRow
                    label="Transaction Ref"
                    value={detailOrder.transactionRef}
                  />
                )}
                <DetailRow
                  label="Refund Status"
                  value={
                    detailOrder.refundStatus === "not_applicable"
                      ? "Not applicable"
                      : detailOrder.refundStatus === "pending_manual"
                        ? "Pending (manual)"
                        : detailOrder.refundStatus === "processed"
                          ? "Processed"
                          : "Failed"
                  }
                />

                <Separator className="my-1" />

                <div>
                  <p className="mb-2 text-sm font-medium text-foreground">
                    Items
                  </p>
                  <div className="space-y-2">
                    {detailOrder.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {item.productName}
                          </p>
                          {item.variantName && (
                            <p className="text-xs text-muted-foreground">
                              {item.variantName}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            Qty: {item.quantity} ×{" "}
                            {formatCurrency(Number(item.unitPrice), "INR")}
                          </p>
                        </div>
                        <span className="font-medium text-foreground">
                          {formatCurrency(Number(item.totalPrice), "INR")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator className="my-1" />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="text-foreground">
                      {formatCurrency(Number(detailOrder.subtotal), "INR")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-base font-semibold text-foreground">
                      Total
                    </span>
                    <span className="text-lg font-bold text-foreground">
                      {formatCurrency(Number(detailOrder.totalAmount), "INR")}
                    </span>
                  </div>
                </div>

                {detailOrder.shippingAddress && (
                  <div className="mt-1">
                    <p className="text-sm font-medium text-foreground">
                      Shipping Address
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                      {detailOrder.shippingAddress}
                    </p>
                  </div>
                )}

                {detailOrder.notes && (
                  <DetailRow label="Notes" value={detailOrder.notes} />
                )}

                <Separator className="my-1" />

                <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3">
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Internal notes — not visible to customer
                  </p>
                  {detailOrder.internalNotes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No internal notes yet.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-3">
                      {detailOrder.internalNotes.map((n) => (
                        <div key={n.id} className="text-sm">
                          <p className="whitespace-pre-line text-foreground">
                            {n.note}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {n.authorNameSnapshot ?? "Admin"} ·{" "}
                            {new Date(n.createdAt).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex flex-col gap-2">
                    <textarea
                      className="min-h-16 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      placeholder="Add an internal note…"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      maxLength={2000}
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {noteText.length}/2000
                      </span>
                      <Button
                        size="sm"
                        onClick={handleAddNote}
                        disabled={isAddingNote || !noteText.trim()}
                      >
                        {isAddingNote ? "Adding…" : "Add Note"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                {detailOrder.status !== "cancelled" &&
                  detailOrder.status !== "completed" &&
                  detailOrder.status !== "shipped" && (
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setDetailOrder(null)
                        setCancelTarget(detailOrder)
                      }}
                    >
                      Cancel Order
                    </Button>
                  )}
                {(detailOrder.status === "confirmed" ||
                  detailOrder.status === "shipped") && (
                  <Button
                    onClick={() => {
                      setDetailOrder(null)
                      handleComplete(detailOrder.id)
                    }}
                  >
                    Mark Completed
                  </Button>
                )}
                {detailOrder.status === "confirmed" && (
                  <Button
                    onClick={() => {
                      setDetailOrder(null)
                      setShipTarget(detailOrder)
                    }}
                  >
                    <TruckIcon className="mr-1 size-4" />
                    Mark Shipped
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <Dialog
        open={!!cancelTarget}
        onOpenChange={() => setCancelTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          {cancelTarget && (
            <>
              <DialogHeader>
                <DialogTitle>Cancel Order</DialogTitle>
                <DialogDescription>
                  {cancelTarget.paymentMode === "upfront"
                    ? "This order was paid online. Cancelling will release the reserved stock and attempt a refund. If the refund cannot be processed automatically, it will be flagged for manual follow-up."
                    : "This order was placed with pay-on-delivery. Cancelling will release the reserved stock. No payment was captured, so no refund is needed."}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setCancelTarget(null)}
                  disabled={isCancelling}
                >
                  Keep order
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleCancel}
                  disabled={isCancelling}
                >
                  {isCancelling ? "Cancelling…" : "Cancel order"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Ship Dialog */}
      <Dialog
        open={!!shipTarget}
        onOpenChange={() => {
          setShipTarget(null)
          setShipCarrier("")
          setShipTracking("")
        }}
      >
        <DialogContent className="sm:max-w-md">
          {shipTarget && (
            <>
              <DialogHeader>
                <DialogTitle>Mark as Shipped</DialogTitle>
                <DialogDescription>
                  Enter shipping details for order {shipTarget.orderNumber}.
                  Carrier and tracking number are optional — you may not have
                  them for all delivery methods.
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Carrier Name
                  </label>
                  <Input
                    value={shipCarrier}
                    onChange={(e) => setShipCarrier(e.target.value)}
                    placeholder="e.g. Nepal Post, Pathao Courier"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Tracking Number
                  </label>
                  <Input
                    value={shipTracking}
                    onChange={(e) => setShipTracking(e.target.value)}
                    placeholder="e.g. NP123456789"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShipTarget(null)
                    setShipCarrier("")
                    setShipTracking("")
                  }}
                  disabled={isShipping}
                >
                  Cancel
                </Button>
                <Button onClick={handleShip} disabled={isShipping}>
                  {isShipping ? "Shipping…" : "Confirm Shipped"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  )
}
