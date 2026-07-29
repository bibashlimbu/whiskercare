import { Suspense } from "react"
import { notFound } from "next/navigation"
import Link from "next/link"
import { eq, and } from "drizzle-orm"

import { db } from "@/db"
import { order, orderPayment } from "@/db/schema"
import { Card, CardContent } from "@/components/ui/card"
import { OrderSimulatedPaymentForm } from "@/components/root/order-simulated-payment-form"

export default function SimulatedOrderPaymentPage({
  params,
}: {
  params: Promise<{ transactionRef: string }>
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-12 text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <SimulatedPaymentContent params={params} />
    </Suspense>
  )
}

async function SimulatedPaymentContent({
  params,
}: {
  params: Promise<{ transactionRef: string }>
}) {
  const { transactionRef } = await params

  const [row] = await db
    .select({
      orderId: order.id,
      status: order.status,
      subtotal: order.subtotal,
      currency: orderPayment.currency,
    })
    .from(orderPayment)
    .innerJoin(order, eq(orderPayment.orderId, order.id))
    .where(and(eq(orderPayment.transactionRef, transactionRef)))
    .limit(1)

  if (!row) notFound()

  if (row.status !== "pending_payment") {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center text-sm text-muted-foreground">
        This payment is no longer pending.{" "}
        <Link href="/" className="underline">
          Back to shop
        </Link>
        .
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <h1 className="mb-6 text-center text-2xl font-semibold tracking-tight text-foreground">
        Complete your payment
      </h1>
      <Card>
        <CardContent className="p-5">
          <OrderSimulatedPaymentForm
            orderId={row.orderId}
            transactionRef={transactionRef}
            amount={Number(row.subtotal ?? 0)}
            currency={row.currency ?? "INR"}
          />
        </CardContent>
      </Card>
    </div>
  )
}
