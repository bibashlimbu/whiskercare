"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { LoaderIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { useCart } from "@/components/root/cart-context"
import { placeOrder } from "@/actions/orders"

export function CheckoutForm() {
  const { items, subtotal, isLoading } = useCart()
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [shippingAddress, setShippingAddress] = useState("")
  const [notes, setNotes] = useState("")

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-sm text-muted-foreground">Loading cart...</p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <p className="text-sm text-muted-foreground">Your cart is empty</p>
        <Button variant="outline" asChild className="rounded-full">
          <Link href="/">Continue Shopping</Link>
        </Button>
      </div>
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!shippingAddress.trim()) {
      toast.error("Please enter a shipping address")
      return
    }

    startTransition(async () => {
      try {
        const result = await placeOrder({
          shippingAddress: shippingAddress.trim(),
          notes: notes.trim() || undefined,
        })

        if (result.success) {
          router.push(`/orders/${result.orderId}/confirmation`)
        } else {
          toast.error(result.message)
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to place order")
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
      {/* Left: shipping form */}
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Shipping Address</h2>
          <div className="mt-3 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                placeholder="Street, city, state, pincode"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                required
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Order Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="Delivery instructions, etc."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right: order summary */}
      <div>
        <div className="sticky top-24 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold text-foreground">Order Summary</h2>

          <div className="mt-4 space-y-3">
            {items.map((item) => {
              const price = item.salePrice ?? item.unitPrice
              return (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">
                      {item.productName}
                    </p>
                    {item.variantName && (
                      <p className="text-xs text-muted-foreground">{item.variantName}</p>
                    )}
                    <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <span className="ml-4 shrink-0 font-medium text-foreground">
                    ₹{(price * item.quantity).toFixed(2)}
                  </span>
                </div>
              )
            })}
          </div>

          <Separator className="my-4" />

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-foreground">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Shipping</span>
              <span className="text-foreground">Calculated at delivery</span>
            </div>
          </div>

          <Separator className="my-4" />

          <div className="flex justify-between">
            <span className="text-base font-semibold text-foreground">Total</span>
            <span className="text-base font-bold text-foreground">₹{subtotal.toFixed(2)}</span>
          </div>

          <Button
            type="submit"
            size="lg"
            className="mt-6 w-full rounded-full"
            disabled={isPending}
          >
            {isPending && <LoaderIcon data-icon="inline-start" className="animate-spin" />}
            {isPending ? "Placing Order..." : "Place Order"}
          </Button>

          <p className="mt-2 text-center text-xs text-muted-foreground">
            Pay on delivery (Cash / Card / UPI)
          </p>
        </div>
      </div>
    </form>
  )
}
