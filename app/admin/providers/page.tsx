import { Suspense } from "react"
import {
  getProviders,
  getServices,
  getProviderById,
  getOpenSlots,
  getProviderBlackouts,
  getAvailabilityOverrides,
  getLatestSlotGenerationRun,
} from "@/db/query/services"
import { getLatestReminderEmailRun } from "@/db/query/bookings"
import { ProvidersWorkspace } from "@/components/admin/providers/providers-workspace"

async function ProvidersContent() {
  const [providers, services, lastRun, lastReminderRun] = await Promise.all([
    getProviders({ includeInactive: true }),
    getServices({ includeInactive: true }),
    getLatestSlotGenerationRun(),
    getLatestReminderEmailRun(),
  ])

  type Detail = {
    assignedServiceIds: string[]
    templates: Awaited<ReturnType<typeof getProviderById>> extends null | {
      templates: infer T
    }
      ? T
      : never
    openSlots: Awaited<ReturnType<typeof getOpenSlots>>
    blackouts: Awaited<ReturnType<typeof getProviderBlackouts>>
    overrides: Awaited<ReturnType<typeof getAvailabilityOverrides>>
  }

  const details: Record<string, Detail> = {}

  // Fetch each provider's four detail queries in parallel (one Promise.all
  // per provider, all providers concurrently) instead of serially awaiting
  // inside a for-loop. The detail shape is preserved exactly.
  await Promise.all(
    providers.map(async (p) => {
      const [detail, openSlots, blackouts, overrides] = await Promise.all([
        getProviderById(p.id),
        getOpenSlots(p.id),
        getProviderBlackouts(p.id),
        getAvailabilityOverrides(p.id),
      ])
      if (detail) {
        details[p.id] = {
          assignedServiceIds: detail.assignedServiceIds,
          templates: detail.templates,
          openSlots,
          blackouts,
          overrides,
        }
      }
    }),
  )

  return (
    <ProvidersWorkspace
      providers={providers}
      services={services}
      details={details}
      lastRun={
        lastRun
          ? { ranAt: lastRun.ranAt, successCount: lastRun.successCount, failureCount: lastRun.failureCount }
          : null
      }
      lastReminderRun={
        lastReminderRun
          ? { ranAt: lastReminderRun.ranAt, successCount: lastReminderRun.successCount, failureCount: lastReminderRun.failureCount }
          : null
      }
    />
  )
}

export default function ProvidersPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-muted-foreground">Loading...</div>}
    >
      <ProvidersContent />
    </Suspense>
  )
}
