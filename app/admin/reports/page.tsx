import { Suspense } from "react"

import {
  getBookingReportSummary,
  getBookingsByService,
  getBookingsByProvider,
  getBookingsByStatus,
  type BookingReportSummary,
  type BookingsByServiceRow,
  type BookingsByProviderRow,
  type BookingsByStatusRow,
} from "@/db/query/reports"
import { ReportsWorkspace } from "@/components/admin/reports/reports-workspace"

export type ReportPreset = "7d" | "30d" | "90d" | "this_month"

const PRESET_KEYS: ReportPreset[] = ["7d", "30d", "90d", "this_month"]

function computeRange(preset: ReportPreset): { from: Date; to: Date } {
  const now = new Date()
  const to = new Date(now)
  to.setHours(23, 59, 59, 999)

  if (preset === "this_month") {
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
    return { from, to }
  }

  const days = preset === "7d" ? 7 : preset === "30d" ? 30 : 90
  const from = new Date(now)
  from.setDate(from.getDate() - (days - 1))
  from.setHours(0, 0, 0, 0)
  return { from, to }
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function ReportsContent({ searchParams }: Props) {
  const sp = await searchParams
  const rawRange = typeof sp.range === "string" ? sp.range : "30d"
  const preset: ReportPreset = PRESET_KEYS.includes(rawRange as ReportPreset)
    ? (rawRange as ReportPreset)
    : "30d"

  const { from, to } = computeRange(preset)

  const [summary, byService, byProvider, byStatus] = await Promise.all([
    getBookingReportSummary(from, to),
    getBookingsByService(from, to),
    getBookingsByProvider(from, to),
    getBookingsByStatus(from, to),
  ])

  const data = { summary, byService, byProvider, byStatus } as {
    summary: BookingReportSummary
    byService: BookingsByServiceRow[]
    byProvider: BookingsByProviderRow[]
    byStatus: BookingsByStatusRow[]
  }

  return (
    <ReportsWorkspace
      preset={preset}
      rangeFrom={from}
      rangeTo={to}
      data={data}
    />
  )
}

export default function ReportsPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<div className="p-8 text-muted-foreground">Loading...</div>}
    >
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  )
}
