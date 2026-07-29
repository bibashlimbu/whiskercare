import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getBookingByManageToken } from "@/db/query/bookings"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BookingManageActions } from "@/components/root/booking-manage-actions"
import { formatPaymentMethod } from "@/lib/bookings/format"
import { formatAppointment } from "@/lib/bookings/format-time"

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
}

const REFUND_LABELS: Record<string, string> = {
  pending_manual: "Your refund is being processed and may take a few business days.",
  processed: "Your refund has been processed.",
}

export default function ManageBookingPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-8 text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <ManageBookingContent params={params} />
    </Suspense>
  )
}

async function ManageBookingContent({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  const booking = await getBookingByManageToken(token)
  if (!booking) notFound()

  const isCancelled = booking.status === "cancelled"
  const isCompleted = booking.status === "completed"
  const isPending = booking.status === "pending_payment"

  const now = new Date()
  const cancelDeadline = new Date(booking.startsAt.getTime() - 2 * 60 * 60_000)
  const cancellable =
    booking.status === "confirmed" && now < cancelDeadline
  const reschedulable = cancellable

  const methodLabel = formatPaymentMethod(booking.paymentModeChoice)
  const paymentLabel = isPending
    ? `${methodLabel} · Awaiting payment`
    : booking.paymentStatus === "success"
      ? `${methodLabel} · Paid`
      : booking.paymentStatus === "failed" || booking.paymentStatus === "cancelled"
        ? `${methodLabel} · Payment failed`
        : methodLabel

  const refundNote =
    booking.refundStatus !== "not_applicable"
      ? REFUND_LABELS[booking.refundStatus] ?? null
      : null

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Manage your booking
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          View details or cancel your appointment.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Status</span>
            <Badge
              variant={
                isCancelled
                  ? "destructive"
                  : isCompleted
                    ? "secondary"
                    : "default"
              }
            >
              {STATUS_LABELS[booking.status] ?? booking.status}
            </Badge>
          </div>
          <Row label="Service" value={booking.serviceName} />
          <Row label="Provider" value={booking.providerName} />
          <Row label="When" value={formatAppointment(booking.startsAt)} />
          <Row label="Pet" value={booking.petName} />
          <Row
            label="Price"
            value={`₹${Number(booking.servicePrice).toFixed(2)}`}
          />
          <Row label="Payment" value={paymentLabel} />
          <Row label="Reference" value={booking.confirmationCode} />
          {booking.notes ? <Row label="Notes" value={booking.notes} /> : null}
          {refundNote ? (
            <div className="border-t border-border pt-3">
              <p className="text-sm text-muted-foreground">{refundNote}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="mt-6 flex items-center justify-center gap-3">
        <BookingManageActions
          token={token}
          cancellable={cancellable}
          reschedulable={reschedulable}
          isCancelled={isCancelled}
        />
        <Button asChild variant="outline">
          <Link href="/consult-vet">Book another service</Link>
        </Button>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-border pt-3 first:border-0 first:pt-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  )
}
