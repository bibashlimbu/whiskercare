import { Suspense } from "react"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { getBookingByManageToken, getReschedulableSlots } from "@/db/query/bookings"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BackButton } from "@/components/ui/back-button"
import { formatAppointment, formatAppointmentTime } from "@/lib/bookings/format-time"

function formatSlot(date: Date): string {
  return formatAppointment(date)
}

function formatTime(date: Date): string {
  return formatAppointmentTime(date)
}

export default function ReschedulePage({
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
      <RescheduleContent params={params} />
    </Suspense>
  )
}

async function RescheduleContent({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  const booking = await getBookingByManageToken(token)
  if (!booking) notFound()

  const now = new Date()
  const cancelDeadline = new Date(booking.startsAt.getTime() - 2 * 60 * 60_000)
  const reschedulable =
    booking.status === "confirmed" && now < cancelDeadline

  if (!reschedulable) redirect(`/bookings/manage/${token}`)

  const slots = await getReschedulableSlots(booking.id)

  const slotsByDay = new Map<string, typeof slots>()
  for (const slot of slots) {
    const key = slot.startsAt.toLocaleDateString([], {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric",
    })
    const list = slotsByDay.get(key) ?? []
    list.push(slot)
    slotsByDay.set(key, list)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mt-4 mb-6">
        <div className="flex items-center gap-2">
          <BackButton href={`/bookings/manage/${token}`} />
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Reschedule booking
          </h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a new time for {booking.serviceName} with {booking.providerName}.
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="flex flex-col gap-2 p-5">
          <p className="text-sm text-muted-foreground">
            Current appointment
          </p>
          <p className="text-sm font-medium text-foreground">
            {formatSlot(booking.startsAt)} – {formatTime(booking.endsAt)}
          </p>
          <p className="text-sm text-muted-foreground">
            Pet: {booking.petName}
          </p>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Available slots
        </h2>
        {slots.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No other open slots for {booking.providerName} right now. Please
            check back later or cancel and rebook with a different provider.
          </p>
        ) : (
          <div className="flex flex-col gap-5">
            {Array.from(slotsByDay.entries()).map(([day, daySlots]) => (
              <div key={day}>
                <h3 className="mb-2 text-sm font-medium text-foreground">
                  {day}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {daySlots.map((slot) => (
                    <Link
                      key={slot.id}
                      href={`/bookings/manage/${token}/reschedule/${slot.id}`}
                      className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground transition-colors hover:border-primary"
                    >
                      {formatTime(slot.startsAt)}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <Button asChild variant="outline">
          <Link href={`/bookings/manage/${token}`}>Back to booking</Link>
        </Button>
      </div>
    </div>
  )
}
