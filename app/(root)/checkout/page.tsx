import { Suspense } from "react"

import { CheckoutForm } from "@/components/root/checkout-form"
import { BuyNowSummary } from "@/components/root/buy-now-summary"

type SearchParams = Promise<{
  mode?: string
  productId?: string
  variantId?: string
  quantity?: string
}>

async function CheckoutContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams

  if (sp.mode === "buy-now") {
    return (
      <>
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review your item and proceed to payment
        </p>
        <BuyNowSummary productId={sp.productId} variantId={sp.variantId} quantity={sp.quantity} />
      </>
    )
  }

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Review your items and place your order
      </p>

      <CheckoutForm />
    </>
  )
}

export default function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <CheckoutContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
