import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { headers } from "next/headers"
import { eq } from "drizzle-orm"

import { db } from "@/db"
import { bookingSlot } from "@/db/schema"
import { auth } from "@/lib/auth"
import {
  getActiveServicesForBooking,
  getProvidersForService,
} from "@/db/query/services"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { BookingDetailsForm } from "@/components/root/booking-details-form"
import { BackButton } from "@/components/ui/back-button"

export default function BookSlotPage({
  params,
  searchParams,
}: {
  params: Promise<{ serviceId: string; slotId: string }>
  searchParams: Promise<{ provider?: string }>
}) {
  return (
    <Suspense fallback={<BookSlotSkeleton />}>
      <BookSlotContent params={params} searchParams={searchParams} />
    </Suspense>
  )
}

function BookSlotSkeleton() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center gap-2">
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="mt-4 mb-6 h-7 w-36" />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-20 w-full rounded-md" />
          </div>
          <Skeleton className="h-10 w-32 rounded-md" />
        </CardContent>
      </Card>
    </div>
  )
}

async function BookSlotContent({
  params,
  searchParams,
}: {
  params: Promise<{ serviceId: string; slotId: string }>
  searchParams: Promise<{ provider?: string }>
}) {
  const { serviceId, slotId } = await params
  const { provider: providerId } = await searchParams

  const services = await getActiveServicesForBooking()
  const service = services.find((s) => s.id === serviceId)
  if (!service) notFound()

  if (!providerId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-sm text-muted-foreground">
          Missing provider selection.{" "}
          <Link href={`/consult-vet/book/${serviceId}`} className="underline">
            Choose a provider
          </Link>
          .
        </p>
      </div>
    )
  }

  const providers = await getProvidersForService(serviceId)
  const provider = providers.find((p) => p.id === providerId)
  if (!provider) notFound()

  const [slot] = await db
    .select()
    .from(bookingSlot)
    .where(eq(bookingSlot.id, slotId))
    .limit(1)

  const now = new Date()
  if (
    !slot ||
    slot.providerId !== providerId ||
    slot.isBlocked ||
    slot.isBooked ||
    slot.startsAt <= now
  ) {
    notFound()
  }

  const session = await auth.api.getSession({ headers: await headers() })

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">

      <div className="flex items-center gap-2">
        <BackButton />

        <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight text-foreground">
          Your details
        </h1>

      </div>


      <Card>
        <CardContent className="p-5">
          <BookingDetailsForm
            serviceId={service.id}
            providerId={provider.id}
            slotId={slot.id}
            serviceName={service.name}
            providerName={provider.name}
            price={Number(service.price)}
            paymentMode={service.paymentMode}
            durationMinutes={service.durationMinutes}
            slotStartsAt={slot.startsAt.toISOString()}
            user={
              session?.user
                ? {
                  name: session.user.name,
                  email: session.user.email,
                }
                : null
            }
          />
        </CardContent>
      </Card>
    </div>
  )
}
