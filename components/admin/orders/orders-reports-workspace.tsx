"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { BarChart3Icon, CheckCircle2Icon, XCircleIcon, DollarSignIcon, TrendingDownIcon } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/format-currency"
import type {
  OrderReportSummary,
  OrdersByStatusRow,
  TopProductRow,
  OrdersByPaymentModeRow,
} from "@/db/query/orders-report"
import type { OrderReportPreset } from "@/app/admin/orders/reports/page"

type Props = {
  preset: OrderReportPreset
  rangeFrom: Date
  rangeTo: Date
  data: {
    summary: OrderReportSummary
    byStatus: OrdersByStatusRow[]
    topProducts: TopProductRow[]
    byPaymentMode: OrdersByPaymentModeRow[]
  }
}

const PRESET_LABELS: Record<OrderReportPreset, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  this_month: "This month",
}

const STATUS_ORDER = [
  "pending_payment",
  "confirmed",
  "shipped",
  "cancelled",
  "completed",
] as const

const PAYMENT_MODE_LABELS: Record<string, string> = {
  upfront: "Upfront (eSewa)",
  pay_on_delivery: "Pay on Delivery (COD)",
}

export function OrdersReportsWorkspace({ preset, rangeFrom, rangeTo, data }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handlePresetChange = (value: string) => {
    startTransition(() => {
      router.push(`/admin/orders/reports?range=${value}`)
    })
  }

  const { summary, byStatus, topProducts, byPaymentMode } = data

  // Merge query results into a complete 5-status list, filling missing with 0
  const statusMap = new Map(byStatus.map((r) => [r.status, r.count]))
  const sortedStatusRows = STATUS_ORDER.map((s) => ({
    status: s,
    count: statusMap.get(s) ?? 0,
  }))

  // Sort payment mode rows: upfront first
  const paymentModeOrder = ["upfront", "pay_on_delivery"]
  const sortedPaymentModeRows = [...byPaymentMode].sort(
    (a, b) => paymentModeOrder.indexOf(a.paymentMode) - paymentModeOrder.indexOf(b.paymentMode),
  )

  const rangeLabel = `${rangeFrom.toLocaleDateString()} – ${rangeTo.toLocaleDateString()}`

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Order Reports
          </h1>
          <p className="text-sm text-muted-foreground">
            {isPending ? "Updating…" : rangeLabel}
          </p>
        </div>
        <Select value={preset} onValueChange={handlePresetChange} disabled={isPending}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PRESET_LABELS) as OrderReportPreset[]).map((key) => (
              <SelectItem key={key} value={key}>
                {PRESET_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        <StatCard
          icon={<BarChart3Icon className="h-5 w-5 text-muted-foreground" />}
          label="Total Orders"
          value={String(summary.totalOrders)}
          muted
        />
        <StatCard
          icon={<CheckCircle2Icon className="h-5 w-5 text-muted-foreground" />}
          label="Completed"
          value={String(summary.completedOrders)}
          muted
        />
        <StatCard
          icon={<XCircleIcon className="h-5 w-5 text-muted-foreground" />}
          label="Cancelled"
          value={String(summary.cancelledOrders)}
          muted
        />
        <StatCard
          icon={<DollarSignIcon className="h-5 w-5 text-muted-foreground" />}
          label="Revenue"
          value={formatCurrency(summary.totalRevenue, "INR")}
        />
        <StatCard
          icon={<TrendingDownIcon className="h-5 w-5 text-muted-foreground" />}
          label="Cancellation Rate"
          value={`${summary.cancellationRate}%`}
          muted
        />
      </div>

      <p className="text-xs text-muted-foreground">
        Revenue counts confirmed, shipped, and completed orders only. Based on
        each order&apos;s snapshotted item prices — historically accurate even if
        product prices changed later.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Orders by Status</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Count</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedStatusRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="py-6 text-center text-muted-foreground">
                    No orders in this period
                  </TableCell>
                </TableRow>
              ) : (
                sortedStatusRows.map((row) => (
                  <TableRow key={row.status}>
                    <TableCell className="font-medium capitalize">
                      {row.status.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell className="text-right">{row.count}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Products</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Units Sold</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                    No orders in this period
                  </TableCell>
                </TableRow>
              ) : (
                topProducts.map((row) => (
                  <TableRow key={row.productId}>
                    <TableCell className="font-medium">{row.productName}</TableCell>
                    <TableCell className="text-right">{row.unitsSold}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.revenue, "INR")}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Orders by Payment Mode</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedPaymentModeRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                    No orders in this period
                  </TableCell>
                </TableRow>
              ) : (
                sortedPaymentModeRows.map((row) => (
                  <TableRow key={row.paymentMode}>
                    <TableCell className="font-medium">
                      {PAYMENT_MODE_LABELS[row.paymentMode] ?? row.paymentMode}
                    </TableCell>
                    <TableCell className="text-right">{row.count}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.revenue, "INR")}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  muted = false,
}: {
  icon: React.ReactNode
  label: string
  value: string
  muted?: boolean
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 p-4">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-sm text-muted-foreground">{label}</span>
        </div>
        <span className={`text-2xl font-semibold ${muted ? "text-foreground" : "text-foreground"}`}>
          {value}
        </span>
      </CardContent>
    </Card>
  )
}
