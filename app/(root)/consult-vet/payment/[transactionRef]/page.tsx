import { Suspense } from "react"
import { notFound } from "next/navigation"
import { eq, and } from "drizzle-orm"

import { db } from "@/db"
import { booking, service } from "@/db/schema"
import { Card, CardContent } from "@/components/ui/card"
import { SimulatedPaymentForm } from "@/components/root/simulated-payment-form"

export default function SimulatedPaymentPage({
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
      bookingId: booking.id,
      status: booking.status,
      servicePrice: service.price,
    })
    .from(booking)
    .leftJoin(service, eq(booking.serviceId, service.id))
    .where(and(eq(booking.transactionRef, transactionRef)))
    .limit(1)

  if (!row) notFound()

  if (row.status !== "pending_payment") {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center text-sm text-muted-foreground">
        This payment is no longer pending.{" "}
        <a href="/consult-vet" className="underline">
          Back to services
        </a>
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
          <SimulatedPaymentForm
            bookingId={row.bookingId}
            transactionRef={transactionRef}
            amount={Number(row.servicePrice ?? 0)}
            currency="NPR"
          />
        </CardContent>
      </Card>
    </div>
  )
}
