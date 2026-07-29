import { Card, CardContent } from "@/components/ui/card"
import { BookingFindForm } from "@/components/root/booking-find-form"

export default function FindBookingPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Find your booking
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter the email and reference code from your confirmation to manage
          your booking.
        </p>
      </div>

      <Card>
        <CardContent className="p-5">
          <BookingFindForm />
        </CardContent>
      </Card>
    </div>
  )
}
