import { Suspense } from "react"
import {
  getServices,
  getProviders,
  getServiceAssignments,
} from "@/db/query/services"
import { ServicesWorkspace } from "@/components/admin/services/services-workspace"

async function ServicesContent() {
  const [services, providers, assignments] = await Promise.all([
    getServices({ includeInactive: true }),
    getProviders({ includeInactive: true }),
    getServiceAssignments(),
  ])

  return (
    <ServicesWorkspace
      services={services}
      providers={providers}
      assignments={assignments}
    />
  )
}

export default function ServicesPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-muted-foreground">Loading...</div>}
    >
      <ServicesContent />
    </Suspense>
  )
}
