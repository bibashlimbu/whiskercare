import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getBookingConfirmation } from "@/db/query/services"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BookingPrintButton } from "@/components/root/booking-print-button"
import { formatPaymentMethod } from "@/lib/bookings/format"
import { formatAppointment, formatAppointmentTime } from "@/lib/bookings/format-time"

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
}

function formatSlot(date: Date): string {
  return formatAppointment(date)
}

export default function BookingConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookingId: string }>
  searchParams: Promise<{ status?: string }>
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-8 text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <BookingConfirmationContent params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function BookingConfirmationContent({
  params,
  searchParams,
}: {
  params: Promise<{ bookingId: string }>
  searchParams: Promise<{ status?: string }>
}) {
  const { bookingId } = await params
  const { status: statusParam } = await searchParams

  const booking = await getBookingConfirmation(bookingId)
  if (!booking) notFound()

  const isPending = booking.status === "pending_payment"
  const isCancelled = booking.status === "cancelled"
  const isCompleted = booking.status === "completed"

  const methodLabel = formatPaymentMethod(
    booking.paymentModeChoice,
    booking.servicePaymentMode,
  )
  const paymentLabel =
    methodLabel === "Pay upfront"
      ? `${booking.paymentGateway === "esewa" ? "eSewa" : "Online"} · ${
          booking.paymentStatus === "success"
            ? "Paid"
            : booking.paymentStatus === "failed" ||
                booking.paymentStatus === "cancelled"
              ? "Failed"
              : "Pending"
        }`
      : methodLabel

  const headline = isPending
    ? "Booking pending"
    : isCancelled
      ? "Booking cancelled"
      : "Booking confirmed"

  const detailMessage = isCancelled ? (
    <p className="mt-2 text-sm text-destructive">
      Your slot has been released. You can book another service if you like.
    </p>
  ) : isCompleted ? (
    <p className="mt-2 text-sm text-muted-foreground">
      Thank you — we hope the appointment went well.
    </p>
  ) : (
    <p className="mt-2 text-sm text-muted-foreground">
      Here are the details of your appointment.
    </p>
  )

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div id="appointment-print">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {headline}
          </h1>
          {/* Messaging is derived purely from the server-known booking
              state — never from the caller-controlled statusParam. */}
          {detailMessage}
        </div>

        <Card>
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge variant={isPending ? "outline" : "default"}>
                {STATUS_LABELS[booking.status] ?? booking.status}
              </Badge>
            </div>
            <Row label="Service" value={booking.serviceName} />
            <Row label="Provider" value={booking.providerName} />
            <Row label="When" value={formatSlot(booking.startsAt)} />
            <Row label="Duration" value={`${booking.serviceDuration} min`} />
            <Row label="Pet" value={booking.petName} />
            <Row label="Booking reference" value={booking.confirmationCode} />
            <Row
              label="Price"
              value={`₹${Number(booking.servicePrice).toFixed(2)}`}
            />
            <Row label="Payment" value={paymentLabel} />
            {booking.notes ? <Row label="Notes" value={booking.notes} /> : null}
            {booking.guestEmail ? (
              <Row label="Contact" value={booking.guestEmail} />
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        {isPending && booking.transactionRef ? (
          <Button asChild>
            <Link href={`/consult-vet/payment/${booking.transactionRef}`}>
              Complete payment
            </Link>
          </Button>
        ) : null}
        <Button asChild variant="outline">
          <Link href={`/bookings/manage/${booking.manageToken}`}>
            Manage booking
          </Link>
        </Button>
        <BookingPrintButton />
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
