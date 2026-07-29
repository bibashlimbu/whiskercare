import { Suspense } from "react"

import {
  getOrderReportSummary,
  getOrdersByStatus,
  getTopProducts,
  getOrdersByPaymentMode,
  type OrderReportSummary,
  type OrdersByStatusRow,
  type TopProductRow,
  type OrdersByPaymentModeRow,
} from "@/db/query/orders-report"
import { OrdersReportsWorkspace } from "@/components/admin/orders/orders-reports-workspace"

export type OrderReportPreset = "7d" | "30d" | "90d" | "this_month"

const PRESET_KEYS: OrderReportPreset[] = ["7d", "30d", "90d", "this_month"]

function computeRange(preset: OrderReportPreset): { from: Date; to: Date } {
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

async function OrderReportsContent({ searchParams }: Props) {
  const sp = await searchParams
  const rawRange = typeof sp.range === "string" ? sp.range : "30d"
  const preset: OrderReportPreset = PRESET_KEYS.includes(rawRange as OrderReportPreset)
    ? (rawRange as OrderReportPreset)
    : "30d"

  const { from, to } = computeRange(preset)
  const range = { from, to }

  const [summary, byStatus, topProducts, byPaymentMode] = await Promise.all([
    getOrderReportSummary(range),
    getOrdersByStatus(range),
    getTopProducts(range),
    getOrdersByPaymentMode(range),
  ])

  const data = { summary, byStatus, topProducts, byPaymentMode } as {
    summary: OrderReportSummary
    byStatus: OrdersByStatusRow[]
    topProducts: TopProductRow[]
    byPaymentMode: OrdersByPaymentModeRow[]
  }

  return (
    <OrdersReportsWorkspace
      preset={preset}
      rangeFrom={from}
      rangeTo={to}
      data={data}
    />
  )
}

export default function OrderReportsPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<div className="p-8 text-muted-foreground">Loading...</div>}
    >
      <OrderReportsContent searchParams={searchParams} />
    </Suspense>
  )
}
