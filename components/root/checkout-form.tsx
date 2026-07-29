"use client"

import { useState, useEffect, useTransition } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { LoaderIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useCart } from "@/components/root/cart-context"
import { useSession } from "@/lib/auth-client"
import { placeOrder } from "@/actions/orders"
import { getShippingRate } from "@/actions/shipping"
import { createAddress } from "@/actions/addresses"
import { EsewaRedirect } from "@/components/root/esewa-redirect"
import {
  CheckoutAddressForm,
  useAddressForm,
} from "@/components/root/checkout-address-form"
import { AddressPicker } from "@/components/shared/address-picker"
import type { OrderAddressInput } from "@/validation/orders"

export function CheckoutForm() {
  const { cartId, items, subtotal, isLoading, clearCart } = useCart()
  const { data: session } = useSession()
  const user = session?.user ?? null
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [paymentMode, setPaymentMode] = useState<"upfront" | "pay_on_delivery">("pay_on_delivery")
  const [redirectData, setRedirectData] = useState<{ url: string; postData: Record<string, string> } | null>(null)
  const [saveAddress, setSaveAddress] = useState(false)
  const [shippingCost, setShippingCost] = useState<number | null>(null)
  const addressForm = useAddressForm()

  // Debounced shipping cost lookup when district changes
  const watchedDistrict = addressForm.watch("district")
  useEffect(() => {
    const val = watchedDistrict?.trim() ?? ""
    if (val.length < 2) return
    const timer = setTimeout(async () => {
      try {
        const result = await getShippingRate(val)
        setShippingCost(result.cost)
      } catch {
        setShippingCost(null)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [watchedDistrict])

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

  if (redirectData) {
    return <EsewaRedirect action={redirectData.url} postData={redirectData.postData} />
  }

  function handleAddressSelect(fields: Record<string, string>) {
    const fieldNames = ["fullName", "phone", "email", "streetAddress", "city", "district", "state", "pinCode", "notes"] as const
    for (const name of fieldNames) {
      addressForm.setValue(name, (fields[name] ?? "").toString())
    }
  }

  const handleSubmit = addressForm.handleSubmit(async (values: OrderAddressInput) => {
    startTransition(async () => {
      try {
        if (!cartId) {
          toast.error("Cart not found. Please refresh and try again.")
          return
        }

        const result = await placeOrder({
          mode: "cart",
          cartId,
          shippingAddress: values,
          paymentMode,
          ...(user
            ? {}
            : {
                guestName: values.fullName,
                guestEmail: values.email,
                guestPhone: values.phone,
              }),
        })

        if (result.success) {
          if (saveAddress && user) {
            await createAddress({
              fields: values as unknown as Record<string, string>,
              isDefault: false,
            })
          }
          if (result.redirectUrl && result.postData) {
            setRedirectData({ url: result.redirectUrl, postData: result.postData })
            return
          }
          await clearCart()
          router.push(`/orders/${result.orderId}/confirmation`)
        } else {
          if (result.fieldErrors) {
            const first = Object.values(result.fieldErrors)[0]?.[0]
            toast.error(first ?? result.message)
          } else {
            toast.error(result.message)
          }
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to place order")
      }
    })
  })

  return (
    <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]" noValidate>
      {/* Left: shipping form */}
      <div className="flex flex-col gap-6">
        <AddressPicker
          isLoggedIn={!!user}
          onSelectAddress={handleAddressSelect}
          saveChecked={saveAddress}
          onSaveChange={setSaveAddress}
        />
        <CheckoutAddressForm form={addressForm} />

        {/* Payment mode */}
        <div>
          <h2 className="text-lg font-semibold text-foreground">Payment Method</h2>
          <RadioGroup
            value={paymentMode}
            onValueChange={(v: string) => setPaymentMode(v as typeof paymentMode)}
            className="mt-3 space-y-3"
          >
            <label
              htmlFor="pay_on_delivery"
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <RadioGroupItem value="pay_on_delivery" id="pay_on_delivery" />
              <div>
                <p className="text-sm font-medium text-foreground">Pay on Delivery</p>
                <p className="text-xs text-muted-foreground">Pay when your order arrives — Cash / Card / UPI</p>
              </div>
            </label>
            <label
              htmlFor="upfront"
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <RadioGroupItem value="upfront" id="upfront" />
              <div>
                <p className="text-sm font-medium text-foreground">Pay Online (eSewa)</p>
                <p className="text-xs text-muted-foreground">Complete payment now via eSewa</p>
              </div>
            </label>
          </RadioGroup>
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
              <span className="text-foreground">
                {shippingCost !== null
                  ? shippingCost === 0
                    ? "Free"
                    : `₹${shippingCost.toFixed(2)}`
                  : "Enter district for rate"}
              </span>
            </div>
          </div>

          <Separator className="my-4" />

          <div className="flex justify-between">
            <span className="text-base font-semibold text-foreground">Total</span>
            <span className="text-base font-bold text-foreground">₹{(subtotal + (shippingCost ?? 0)).toFixed(2)}</span>
          </div>

          <Button
            type="submit"
            size="lg"
            className="mt-6 w-full rounded-full"
            disabled={isPending}
          >
            {isPending && <LoaderIcon data-icon="inline-start" className="animate-spin" />}
            {isPending ? "Placing Order..." : paymentMode === "upfront" ? "Continue to Payment" : "Place Order"}
          </Button>
        </div>
      </div>
    </form>
  )
}
