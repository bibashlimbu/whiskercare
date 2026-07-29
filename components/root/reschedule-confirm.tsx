"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { rescheduleBookingByToken } from "@/actions/bookings"

export function RescheduleConfirm({
  token,
  slotId,
}: {
  token: string
  slotId: string
}) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleConfirm() {
    startTransition(async () => {
      const result = await rescheduleBookingByToken(token, slotId)
      if (result.success) {
        toast.success(result.message)
        router.push(`/bookings/manage/${token}`)
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <Button onClick={handleConfirm} disabled={isPending}>
      {isPending ? "Rescheduling…" : "Confirm reschedule"}
    </Button>
  )
}
