"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { handleEsewaBookingCallback } from "@/actions/bookings"

type Props = {
  bookingId: string
  transactionRef: string
  amount: number
  currency: string
}

export function SimulatedPaymentForm({
  bookingId,
  transactionRef,
  amount,
  currency,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const finish = (status: "SUCCESS" | "CANCELED") => {
    startTransition(async () => {
      const result = await handleEsewaBookingCallback(bookingId, {
        status,
        transactionRef,
        amount,
        currency,
      })
      if (result.success) {
        router.push(`/consult-vet/confirmation/${bookingId}`)
      } else {
        router.push(`/consult-vet/confirmation/${bookingId}?status=failed`)
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
        Simulated payment step — no eSewa credentials are configured in this
        environment, so the real eSewa redirect is mocked locally. Clicking
        &quot;Pay&quot; simulates a successful eSewa callback; &quot;Cancel&quot;
        simulates a failed one.
      </div>
      <div className="flex items-center justify-center gap-3">
        <Button
          onClick={() => finish("SUCCESS")}
          disabled={isPending}
          className="gap-2"
        >
          {isPending ? "Processing..." : `Pay ${currency} ${amount.toFixed(2)}`}
        </Button>
        <Button
          variant="outline"
          onClick={() => finish("CANCELED")}
          disabled={isPending}
        >
          Cancel
        </Button>
      </div>
    </div>
  )
}
