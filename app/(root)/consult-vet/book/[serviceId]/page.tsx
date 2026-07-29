import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  getActiveServicesForBooking,
  getProvidersForService,
  getOpenSlotsForBooking,
} from "@/db/query/services"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { BackButton } from "@/components/ui/back-button"
import { cn } from "@/lib/utils"

export default function BookServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ serviceId: string }>
  searchParams: Promise<{ provider?: string }>
}) {
  return (
    <Suspense fallback={<BookServiceSkeleton />}>
      <BookServiceContent params={params} searchParams={searchParams} />
    </Suspense>
  )
}

function BookServiceSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mt-4 mb-6">
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-md" />
          <Skeleton className="h-7 w-48" />
        </div>
        <Skeleton className="mt-1 h-4 w-64 max-w-full" />
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <Skeleton className="mb-3 h-4 w-36" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-xl border p-4">
                <div className="flex items-start gap-3">
                  <Skeleton className="size-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="mt-1 h-3 w-full" />
                    <Skeleton className="mt-0.5 h-3 w-3/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Skeleton className="mb-3 h-4 w-36" />
          <div className="flex flex-col gap-5">
            {Array.from({ length: 2 }).map((_, dayIdx) => (
              <div key={dayIdx}>
                <Skeleton className="mb-2 h-4 w-40" />
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-9 w-20 rounded-md" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

async function BookServiceContent({
  params,
  searchParams,
}: {
  params: Promise<{ serviceId: string }>
  searchParams: Promise<{ provider?: string }>
}) {
  const { serviceId } = await params
  const { provider: selectedProviderId } = await searchParams

  const services = await getActiveServicesForBooking()
  const service = services.find((s) => s.id === serviceId)
  if (!service) notFound()

  const providers = await getProvidersForService(serviceId)

  const selectedProvider = providers.find((p) => p.id === selectedProviderId)
  const slots = selectedProvider
    ? await getOpenSlotsForBooking(
        selectedProvider.id,
        undefined,
        undefined,
        service.durationMinutes,
      )
    : []

  const slotsByDay = new Map<string, typeof slots>()
  for (const slot of slots) {
    const key = slot.startsAt.toLocaleDateString([], {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric",
    })
    const list = slotsByDay.get(key) ?? []
    list.push(slot)
    slotsByDay.set(key, list)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">

      <div className="mt-4 mb-6">
        <div className="flex items-center gap-2">
          <BackButton href="/consult-vet" />
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {service.name}
          </h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          ₹{Number(service.price).toFixed(2)} · {service.durationMinutes} min
          {service.description ? ` · ${service.description}` : ""}
        </p>
      </div>

      {providers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No providers currently offer this service.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
              {providers.length > 1 ? "Choose a provider" : "Provider"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {providers.map((p) => {
                const active = p.id === selectedProviderId
                return (
                  <Link
                    key={p.id}
                    href={
                      selectedProviderId === p.id
                        ? `/consult-vet/book/${serviceId}`
                        : `/consult-vet/book/${serviceId}?provider=${p.id}`
                    }
                    className={cn(
                      "block rounded-xl border p-4 transition-colors",
                      active
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <Avatar size="lg">
                        {p.photoUrl ? (
                          <AvatarImage src={p.photoUrl} alt={p.name} />
                        ) : null}
                        <AvatarFallback>{getInitials(p.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground">{p.name}</p>
                        {p.bio ? (
                          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                            {p.bio}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>

          {selectedProvider ? (
            <div>
              <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
                Available slots
              </h2>
              {slots.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No open slots for {selectedProvider.name} right now. Please
                  check back later or pick another provider.
                </p>
              ) : (
                <div className="flex flex-col gap-5">
                  {Array.from(slotsByDay.entries()).map(([day, daySlots]) => (
                    <div key={day}>
                      <h3 className="mb-2 text-sm font-medium text-foreground">
                        {day}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {daySlots.map((slot) => (
                          <Link
                            key={slot.id}
                            href={`/consult-vet/book/${serviceId}/${slot.id}?provider=${selectedProvider.id}`}
                            className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground transition-colors hover:border-primary"
                          >
                            {slot.startsAt.toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Select a provider above to see available time slots.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
