import { Suspense } from "react"
import Link from "next/link"
import { getActiveServicesForBooking } from "@/db/query/services"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

const DELIVERY_LABELS: Record<string, string> = {
  in_person: "In-person",
  video: "Video consult",
  phone: "Phone consult",
}

const GROUP_ORDER = ["in_person", "video", "phone"] as const

export default function ConsultVetPage() {
  return (
    <Suspense fallback={<ConsultVetSkeleton />}>
      <ConsultVetContent />
    </Suspense>
  )
}

function ConsultVetSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      </div>

      {GROUP_ORDER.map((mode) => (
        <div key={mode} className="mb-8">
          <Skeleton className="mb-3 h-4 w-28" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-16 rounded-md" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

async function ConsultVetContent() {
  const services = await getActiveServicesForBooking()

  const grouped = GROUP_ORDER.map((mode) => ({
    mode,
    label: DELIVERY_LABELS[mode],
    items: services.filter((s) => s.deliveryMode === mode),
  })).filter((g) => g.items.length > 0)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Book a Service
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Choose a service to see available providers and time slots.
        </p>
      </div>

      {services.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No services are available for booking yet.
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          {grouped.map((group) => (
            <div key={group.mode}>
              <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
                {group.label}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {group.items.map((s) => (
                  <Card key={s.id} className="flex flex-col">
                    <CardContent className="flex flex-1 flex-col gap-3 p-5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-foreground">
                          {s.name}
                        </h3>
                        <Badge variant="secondary" className="shrink-0">
                          {DELIVERY_LABELS[s.deliveryMode]}
                        </Badge>
                      </div>
                      {s.description ? (
                        <p className="text-sm text-muted-foreground">
                          {s.description}
                        </p>
                      ) : null}
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <span className="text-sm font-medium text-foreground">
                          ₹{Number(s.price).toFixed(2)} · {s.durationMinutes} min
                        </span>
                        <Button asChild size="sm">
                          <Link href={`/consult-vet/book/${s.id}`}>Book</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

