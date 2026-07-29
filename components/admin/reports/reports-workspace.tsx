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
  BookingReportSummary,
  BookingsByServiceRow,
  BookingsByProviderRow,
  BookingsByStatusRow,
} from "@/db/query/reports"
import type { ReportPreset } from "@/app/admin/reports/page"

type Props = {
  preset: ReportPreset
  rangeFrom: Date
  rangeTo: Date
  data: {
    summary: BookingReportSummary
    byService: BookingsByServiceRow[]
    byProvider: BookingsByProviderRow[]
    byStatus: BookingsByStatusRow[]
  }
}

const PRESET_LABELS: Record<ReportPreset, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  this_month: "This month",
}

const STATUS_ORDER = ["confirmed", "completed", "pending_payment", "cancelled"] as const

export function ReportsWorkspace({ preset, rangeFrom, rangeTo, data }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handlePresetChange = (value: string) => {
    startTransition(() => {
      router.push(`/admin/reports?range=${value}`)
    })
  }

  const { summary, byService, byProvider, byStatus } = data

  const sortedStatusRows = [...byStatus].sort((a, b) => {
    const ia = STATUS_ORDER.indexOf(a.status as (typeof STATUS_ORDER)[number])
    const ib = STATUS_ORDER.indexOf(b.status as (typeof STATUS_ORDER)[number])
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
  })

  const rangeLabel = `${rangeFrom.toLocaleDateString()} – ${rangeTo.toLocaleDateString()}`

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Booking Reports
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
            {(Object.keys(PRESET_LABELS) as ReportPreset[]).map((key) => (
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
          label="Total Bookings"
          value={String(summary.totalBookings)}
          muted
        />
        <StatCard
          icon={<CheckCircle2Icon className="h-5 w-5 text-muted-foreground" />}
          label="Completed"
          value={String(summary.completedBookings)}
          muted
        />
        <StatCard
          icon={<XCircleIcon className="h-5 w-5 text-muted-foreground" />}
          label="Cancelled"
          value={String(summary.cancelledBookings)}
          muted
        />
        <StatCard
          icon={<DollarSignIcon className="h-5 w-5 text-muted-foreground" />}
          label="Revenue"
          value={formatCurrency(summary.totalRevenue)}
        />
        <StatCard
          icon={<TrendingDownIcon className="h-5 w-5 text-muted-foreground" />}
          label="Cancellation Rate"
          value={`${summary.cancellationRate}%`}
          muted
        />
      </div>

      <p className="text-xs text-muted-foreground">
        Revenue reflects captured payments only (confirmed/completed upfront and
        completed pay-later bookings). It uses current service prices; historical
        price changes are not reflected.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Bookings by Service</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead className="text-right">Bookings</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {byService.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                    No bookings in this period
                  </TableCell>
                </TableRow>
              ) : (
                byService.map((row) => (
                  <TableRow key={row.serviceId}>
                    <TableCell className="font-medium">{row.serviceName}</TableCell>
                    <TableCell className="text-right">{row.bookingCount}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.revenue)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bookings by Provider</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Provider</TableHead>
                <TableHead className="text-right">Bookings</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {byProvider.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                    No bookings in this period
                  </TableCell>
                </TableRow>
              ) : (
                byProvider.map((row) => (
                  <TableRow key={row.providerId}>
                    <TableCell className="font-medium">{row.providerName}</TableCell>
                    <TableCell className="text-right">{row.bookingCount}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.revenue)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bookings by Status</CardTitle>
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
                    No bookings in this period
                  </TableCell>
                </TableRow>
              ) : (
                sortedStatusRows.map((row) => (
                  <TableRow key={row.status}>
                    <TableCell className="font-medium capitalize">{row.status.replace("_", " ")}</TableCell>
                    <TableCell className="text-right">{row.count}</TableCell>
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
