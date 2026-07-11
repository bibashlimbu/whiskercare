import { Suspense } from "react"
import { redirect } from "next/navigation"
import { headers } from "next/headers"

import { auth } from "@/lib/auth"
import { CheckoutForm } from "@/components/root/checkout-form"

async function CheckoutContent() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user) {
    redirect("/login?redirect=/checkout")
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

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <CheckoutContent />
      </Suspense>
    </div>
  )
}
