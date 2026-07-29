"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { cancelBookingByToken } from "@/actions/bookings"

export function BookingManageActions({
  token,
  cancellable,
  reschedulable,
  isCancelled,
}: {
  token: string
  cancellable: boolean
  reschedulable: boolean
  isCancelled: boolean
}) {
  const [isPending, startTransition] = useTransition()
  const [cancelTarget, setCancelTarget] = useState(false)
  const router = useRouter()

  function handleCancel() {
    setCancelTarget(false)
    startTransition(async () => {
      const result = await cancelBookingByToken(token)
      if (result.success) {
        toast.success(result.message)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  if (isCancelled) return null

  return (
    <>
      {reschedulable && (
        <Button
          variant="outline"
          onClick={() => router.push(`/bookings/manage/${token}/reschedule`)}
        >
          Reschedule
        </Button>
      )}
      {cancellable ? (
        <Button
          variant="destructive"
          onClick={() => setCancelTarget(true)}
          disabled={isPending}
        >
          {isPending ? "Cancelling…" : "Cancel booking"}
        </Button>
      ) : null}

      <Dialog open={cancelTarget} onOpenChange={() => setCancelTarget(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel booking</DialogTitle>
            <DialogDescription>
              This will release your slot. If you&apos;ve paid, a refund will
              be attempted and may need manual follow-up.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelTarget(false)}
              disabled={isPending}
            >
              Keep booking
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={isPending}
            >
              {isPending ? "Cancelling…" : "Cancel booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
