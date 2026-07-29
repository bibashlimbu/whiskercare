"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { findOrderByNumberAndEmailAction } from "@/actions/orders"

export function OrderTrackForm() {
  const [email, setEmail] = useState("")
  const [orderNumber, setOrderNumber] = useState("")
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await findOrderByNumberAndEmailAction(email, orderNumber)
      if (result.success) {
        router.push(
          `/track-delivery/${result.orderNumber}?email=${encodeURIComponent(email)}`,
        )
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
        <Label htmlFor="orderNumber">Order Number</Label>
        <Input
          id="orderNumber"
          required
          placeholder="e.g. WC-260719-ABCD"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email used for the order</Label>
        <Input
          id="email"
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Searching\u2026" : "Track my order"}
      </Button>
    </form>
  )
}
