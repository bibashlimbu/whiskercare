import { Suspense } from "react"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { db } from "@/db"
import { bookingSlot } from "@/db/schema"
import { eq } from "drizzle-orm"
import { getBookingByManageToken } from "@/db/query/bookings"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BackButton } from "@/components/ui/back-button"
import { RescheduleConfirm } from "@/components/root/reschedule-confirm"
import { formatAppointment, formatAppointmentTime } from "@/lib/bookings/format-time"

function formatSlot(date: Date): string {
  return formatAppointment(date)
}

function formatTime(date: Date): string {
  return formatAppointmentTime(date)
}

export default function RescheduleConfirmPage({
  params,
}: {
  params: Promise<{ token: string; slotId: string }>
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-8 text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <RescheduleConfirmContent params={params} />
    </Suspense>
  )
}

async function RescheduleConfirmContent({
  params,
}: {
  params: Promise<{ token: string; slotId: string }>
}) {
  const { token, slotId } = await params

  const booking = await getBookingByManageToken(token)
  if (!booking) notFound()

  const now = new Date()
  const cancelDeadline = new Date(booking.startsAt.getTime() - 2 * 60 * 60_000)
  const reschedulable =
    booking.status === "confirmed" && now < cancelDeadline

  if (!reschedulable) redirect(`/bookings/manage/${token}`)

  const [targetSlot] = await db
    .select()
    .from(bookingSlot)
    .where(eq(bookingSlot.id, slotId))
    .limit(1)

  if (
    !targetSlot ||
    targetSlot.providerId !== booking.providerId ||
    targetSlot.isBlocked ||
    targetSlot.isBooked
  ) {
    redirect(`/bookings/manage/${token}/reschedule`)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mt-4 mb-6">
        <div className="flex items-center gap-2">
          <BackButton href={`/bookings/manage/${token}/reschedule`} />
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Confirm reschedule
          </h1>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="flex flex-col gap-4 p-5">
          <div>
            <p className="text-sm text-muted-foreground">Current time</p>
            <p className="text-sm font-medium text-foreground line-through">
              {formatSlot(booking.startsAt)} – {formatTime(booking.endsAt)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">New time</p>
            <p className="text-sm font-medium text-foreground">
              {formatSlot(targetSlot.startsAt)} – {formatTime(targetSlot.endsAt)}
            </p>
          </div>
          <div className="border-t border-border pt-3">
            <p className="text-sm text-muted-foreground">
              Service: {booking.serviceName}
            </p>
            <p className="text-sm text-muted-foreground">
              Provider: {booking.providerName}
            </p>
            <p className="text-sm text-muted-foreground">
              Pet: {booking.petName}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-3">
        <RescheduleConfirm token={token} slotId={slotId} />
        <Button asChild variant="outline">
          <Link href={`/bookings/manage/${token}/reschedule`}>Pick another slot</Link>
        </Button>
      </div>
    </div>
  )
}
