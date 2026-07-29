"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { findBookingByConfirmation } from "@/actions/bookings"

export function BookingFindForm() {
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await findBookingByConfirmation(email, code)
      if (result.success && result.token) {
        router.push(`/bookings/manage/${result.token}`)
      } else if (result.reason === "rate_limited") {
        toast.error(result.message, { duration: 8000 })
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email used for booking</Label>
        <Input
          id="email"
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">Booking reference code</Label>
        <Input
          id="code"
          required
          placeholder="e.g. A1B2C3"
          maxLength={8}
          className="uppercase"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Searching…" : "Find my booking"}
      </Button>
    </form>
  )
}
