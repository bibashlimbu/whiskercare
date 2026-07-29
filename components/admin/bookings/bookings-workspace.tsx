"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { XIcon, EyeIcon, XCircleIcon, CheckCircleIcon, Trash2Icon, CalendarClockIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
  cancelBooking,
  deleteBooking,
  markBookingCompleted,
  markRefundResolved,
  rescheduleBookingByAdmin,
  getReschedulableSlotsForAdmin,
} from "@/actions/bookings"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import type { AdminBookingRow } from "@/db/query/bookings"
import { formatPaymentMethod } from "@/lib/bookings/format"

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Pending Payment",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
}

const STATUS_VARIANT: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending_payment: "outline",
  confirmed: "default",
  cancelled: "destructive",
  completed: "secondary",
}

const REFUND_VARIANT: Record<string, "destructive" | "default"> = {
  pending_manual: "destructive",
  processed: "default",
  failed: "destructive",
}

type Props = {
  bookings: AdminBookingRow[]
  providers: { id: string; name: string; isActive: boolean }[]
  filters: {
    providerId?: string
    status?: string
    dateFrom?: string
    dateTo?: string
  }
  page: number
  totalPages: number
}

export function BookingsWorkspace({
  bookings,
  providers,
  filters,
  page,
  totalPages,
}: Props) {
  const router = useRouter()

  const [detailBooking, setDetailBooking] = useState<AdminBookingRow | null>(
    null,
  )
  const [cancelTarget, setCancelTarget] = useState<AdminBookingRow | null>(
    null,
  )
  const [rescheduleTarget, setRescheduleTarget] = useState<AdminBookingRow | null>(
    null,
  )
  const [rescheduleSlots, setRescheduleSlots] = useState<
    { id: string; startsAt: string; endsAt: string }[]
  >([])
  const [isLoadingSlots, setIsLoadingSlots] = useState(false)
  const [isRescheduling, setIsRescheduling] = useState(false)

  const pendingManualCount = bookings.filter(
    (b) => b.refundStatus === "pending_manual",
  ).length

  const updateFilters = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams()
    const merged = { ...filters, page: String(page), ...updates }
    if (!("page" in updates)) merged.page = "1"
    for (const [k, v] of Object.entries(merged)) {
      if (v) params.set(k, v)
    }
    router.push(`/admin/bookings?${params.toString()}`)
  }

  const goToPage = (p: number) => updateFilters({ page: String(p) })

  const handleToday = () => {
    const today = new Date().toISOString().split("T")[0]
    if (today) {
      updateFilters({ dateFrom: today, dateTo: today })
    }
  }

  const handleClear = () => {
    router.push("/admin/bookings")
  }

  const handleOpenReschedule = async (b: AdminBookingRow) => {
    setRescheduleTarget(b)
    setIsLoadingSlots(true)
    const slots = await getReschedulableSlotsForAdmin(b.id)
    setRescheduleSlots(slots)
    setIsLoadingSlots(false)
  }

  const handleReschedule = async (slotId: string) => {
    if (!rescheduleTarget) return
    setIsRescheduling(true)
    const result = await rescheduleBookingByAdmin(rescheduleTarget.id, slotId)
    setRescheduleTarget(null)
    setIsRescheduling(false)
    if (result.success) {
      toast.success(result.message)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleCancel = async () => {
    if (!cancelTarget) return
    const result = await cancelBooking(cancelTarget.id)
    setCancelTarget(null)
    if (result.success) {
      toast.success(result.message)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleMarkCompleted = async (id: string) => {
    const result = await markBookingCompleted(id)
    if (result.success) {
      toast.success(result.message)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleMarkRefundResolved = async (id: string) => {
    const result = await markRefundResolved(id)
    if (result.success) {
      toast.success(result.message)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Bookings
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage bookings, cancellations, and refunds
          </p>
        </div>
      </div>

      {pendingManualCount > 0 && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="text-sm font-medium text-destructive">
            {pendingManualCount} booking
            {pendingManualCount !== 1 ? "s" : ""} need manual refund follow-up
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={filters.providerId ?? "__all__"}
          onValueChange={(v) =>
            updateFilters({ providerId: v === "__all__" ? undefined : v })
          }
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All providers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All providers</SelectItem>
            {providers.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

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
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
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
        {(filters.providerId ||
          filters.status ||
          filters.dateFrom ||
          filters.dateTo) && (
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

      {bookings.length === 0 ? (
        <p className="text-sm text-muted-foreground">No bookings found.</p>
      ) : (
        <div className="rounded-lg border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Date / Time
                </th>
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Service
                </th>
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Provider
                </th>
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                  Customer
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
              {bookings.map((b) => (
                <tr
                  key={b.id}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-3 py-2 text-foreground whitespace-nowrap">
                    {b.startsAt.toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    {b.startsAt.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {b.serviceName}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {b.providerName}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-foreground">{b.customerName}</span>
                      <Badge
                        variant={
                          b.customerType === "guest" ? "outline" : "secondary"
                        }
                        className="text-[10px]"
                      >
                        {b.customerType === "guest" ? "Guest" : "Account"}
                      </Badge>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={STATUS_VARIANT[b.status]}>
                      {STATUS_LABELS[b.status]}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-muted-foreground">
                        {formatPaymentMethod(b.paymentModeChoice, b.paymentMode)}
                      </span>
                      {b.refundStatus !== "not_applicable" && (
                        <Badge
                          variant={REFUND_VARIANT[b.refundStatus]}
                          className="text-[10px]"
                        >
                          {b.refundStatus === "pending_manual"
                            ? "Refund pending"
                            : b.refundStatus === "processed"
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
                        onClick={() => setDetailBooking(b)}
                      >
                        <EyeIcon className="size-4" />
                      </Button>
                      {b.status !== "cancelled" && b.status !== "completed" && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setCancelTarget(b)}
                          >
                            <XCircleIcon className="size-4" />
                          </Button>
                          {b.status === "confirmed" && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-primary hover:text-primary"
                                onClick={() => handleMarkCompleted(b.id)}
                              >
                                <CheckCircleIcon className="size-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-muted-foreground hover:text-foreground"
                                onClick={() => handleOpenReschedule(b)}
                              >
                                <CalendarClockIcon className="size-4" />
                              </Button>
                            </>
                          )}
                        </>
                      )}
                      {b.paymentStatus === "success" ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled
                          title="Paid bookings must be cancelled and refunded, not deleted"
                        >
                          <Trash2Icon className="size-4" />
                        </Button>
                      ) : (
                        <ConfirmDeleteDialog
                          itemLabel="booking"
                          onConfirm={async () => {
                            const r = await deleteBooking(b.id)
                            if (r.success) {
                              toast.success("Booking deleted")
                            } else {
                              toast.error(r.message)
                            }
                            router.refresh()
                          }}
                        >
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                            <Trash2Icon className="size-4" />
                          </Button>
                        </ConfirmDeleteDialog>
                      )}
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
        open={!!detailBooking}
        onOpenChange={() => setDetailBooking(null)}
      >
        <DialogContent className="sm:max-w-lg">
          {detailBooking && (
            <>
              <DialogHeader>
                <DialogTitle>Booking Details</DialogTitle>
                <DialogDescription>{detailBooking.id}</DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-3 text-sm">
                <DetailRow label="Service" value={detailBooking.serviceName} />
                <DetailRow label="Provider" value={detailBooking.providerName} />
                <DetailRow
                  label="Date / Time"
                  value={`${detailBooking.startsAt.toLocaleDateString([], { weekday: "short", year: "numeric", month: "short", day: "numeric" })}, ${detailBooking.startsAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – ${detailBooking.endsAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                />
                <DetailRow
                  label="Customer"
                  value={`${detailBooking.customerName} (${detailBooking.customerType})`}
                />
                <DetailRow
                  label="Customer Email"
                  value={detailBooking.customerEmail ?? "—"}
                />
                <DetailRow label="Pet Name" value={detailBooking.petName} />
                <DetailRow label="Reference Code" value={detailBooking.confirmationCode} />
                {detailBooking.notes && (
                  <DetailRow label="Notes" value={detailBooking.notes} />
                )}
                <DetailRow
                  label="Status"
                  value={STATUS_LABELS[detailBooking.status]}
                />
                <DetailRow
                  label="Payment Mode"
                  value={formatPaymentMethod(
                    detailBooking.paymentModeChoice,
                    detailBooking.paymentMode,
                  )}
                />
                {detailBooking.transactionRef && (
                  <DetailRow
                    label="Transaction Ref"
                    value={detailBooking.transactionRef}
                  />
                )}
                <DetailRow
                  label="Refund Status"
                  value={
                    detailBooking.refundStatus === "not_applicable"
                      ? "Not applicable"
                      : detailBooking.refundStatus === "pending_manual"
                        ? "Pending (manual)"
                        : detailBooking.refundStatus === "processed"
                          ? "Processed"
                          : "Failed"
                  }
                />
              </div>
              <DialogFooter>
                {detailBooking.status !== "cancelled" &&
                  detailBooking.status !== "completed" && (
                    <>
                      <Button
                        variant="destructive"
                        onClick={() => {
                          setDetailBooking(null)
                          setCancelTarget(detailBooking)
                        }}
                      >
                        Cancel Booking
                      </Button>
                      {detailBooking.status === "confirmed" && (
                        <Button
                          onClick={() => {
                            setDetailBooking(null)
                            handleMarkCompleted(detailBooking.id)
                          }}
                        >
                          Mark Completed
                        </Button>
                      )}
                    </>
                  )}
                {detailBooking.refundStatus === "pending_manual" && (
                  <Button
                    onClick={() => {
                      setDetailBooking(null)
                      handleMarkRefundResolved(detailBooking.id)
                    }}
                  >
                    Mark Refund Resolved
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
                <DialogTitle>Cancel Booking</DialogTitle>
                <DialogDescription>
                  {cancelTarget.paymentStatus === "success"
                    ? "This paid booking will be cancelled, the slot released, and a refund will be attempted. If the refund cannot be processed automatically, it will be flagged for manual follow-up."
                    : "The slot will be released and the booking cancelled. No payment was captured, so no refund is needed."}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setCancelTarget(null)}
                >
                  Keep booking
                </Button>
                <Button variant="destructive" onClick={handleCancel}>
                  Cancel booking
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog
        open={!!rescheduleTarget}
        onOpenChange={() => setRescheduleTarget(null)}
      >
        <DialogContent className="sm:max-w-lg">
          {rescheduleTarget && (
            <>
              <DialogHeader>
                <DialogTitle>Reschedule Booking</DialogTitle>
                <DialogDescription>
                  Pick a new time slot for {rescheduleTarget.customerName}&apos;s {rescheduleTarget.serviceName} appointment.
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                {isLoadingSlots ? (
                  <p className="text-sm text-muted-foreground">Loading slots…</p>
                ) : rescheduleSlots.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No other open slots for this provider right now.
                  </p>
                ) : (
                  rescheduleSlots.map((slot) => {
                    const startsAt = new Date(slot.startsAt)
                    const endsAt = new Date(slot.endsAt)
                    return (
                      <Button
                        key={slot.id}
                        variant="outline"
                        className="justify-between"
                        disabled={isRescheduling}
                        onClick={() => handleReschedule(slot.id)}
                      >
                        <span>
                          {startsAt.toLocaleDateString([], {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          {startsAt.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          –{" "}
                          {endsAt.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </Button>
                    )
                  })
                )}
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setRescheduleTarget(null)}
                  disabled={isRescheduling}
                >
                  Cancel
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
