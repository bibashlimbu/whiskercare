import { sql } from "drizzle-orm"

import { db } from "@/db"

const REVENUE_CASE = sql`(
  CASE
    WHEN (
      ${sql.raw(`"booking"."transaction_ref"`)} IS NOT NULL
      AND ${sql.raw(`"booking"."status"`)} IN ('confirmed', 'completed')
      AND EXISTS (
        SELECT 1 FROM "payment_transaction" pt
        WHERE pt."booking_id" = "booking"."id"
          AND pt."status" = 'success'
      )
    )
    OR (
      ${sql.raw(`"booking"."payment_mode_choice"`)} = 'pay_later'
      AND ${sql.raw(`"booking"."status"`)} = 'completed'
    )
    THEN COALESCE(
      (
        SELECT pt."amount"::numeric FROM "payment_transaction" pt
        WHERE pt."booking_id" = "booking"."id"
          AND pt."status" = 'success'
        LIMIT 1
      ),
      ${sql.raw(`"service"."price"`)}::numeric
    )
    ELSE 0
  END
)`

export type BookingReportSummary = {
  totalBookings: number
  completedBookings: number
  cancelledBookings: number
  totalRevenue: number
  cancellationRate: number
}

export async function getBookingReportSummary(
  dateFrom: Date,
  dateTo: Date,
): Promise<BookingReportSummary> {
  const result = await db.execute(sql`
    SELECT
      count(*)::int                                          AS "totalBookings",
      count(*) FILTER (WHERE "booking"."status" = 'completed')::int AS "completedBookings",
      count(*) FILTER (WHERE "booking"."status" = 'cancelled')::int  AS "cancelledBookings",
      COALESCE(SUM(${REVENUE_CASE}), 0)::numeric             AS "totalRevenue",
      CASE
        WHEN count(*) > 0
        THEN ROUND(count(*) FILTER (WHERE "booking"."status" = 'cancelled')::numeric / count(*) * 100, 1)
        ELSE 0
      END::numeric                                           AS "cancellationRate"
    FROM "booking"
    INNER JOIN "service" ON "service"."id" = "booking"."service_id"
    WHERE "booking"."created_at" >= ${dateFrom}
      AND "booking"."created_at" <= ${dateTo}
  `)

  const row = result.rows[0] as Record<string, unknown> | undefined
  return {
    totalBookings: Number(row?.totalBookings ?? 0),
    completedBookings: Number(row?.completedBookings ?? 0),
    cancelledBookings: Number(row?.cancelledBookings ?? 0),
    totalRevenue: Number(row?.totalRevenue ?? 0),
    cancellationRate: Number(row?.cancellationRate ?? 0),
  }
}

export type BookingsByServiceRow = {
  serviceId: string
  serviceName: string
  bookingCount: number
  revenue: number
}

export async function getBookingsByService(
  dateFrom: Date,
  dateTo: Date,
): Promise<BookingsByServiceRow[]> {
  const result = await db.execute(sql`
    SELECT
      "booking"."service_id"                       AS "serviceId",
      "service"."name"                              AS "serviceName",
      count(*)::int                                 AS "bookingCount",
      COALESCE(SUM(${REVENUE_CASE}), 0)::numeric    AS "revenue"
    FROM "booking"
    INNER JOIN "service" ON "service"."id" = "booking"."service_id"
    WHERE "booking"."created_at" >= ${dateFrom}
      AND "booking"."created_at" <= ${dateTo}
    GROUP BY "booking"."service_id", "service"."name"
    ORDER BY "revenue" DESC, "bookingCount" DESC
  `)

  const rows = result.rows as Array<Record<string, unknown>>
  return rows.map((row) => ({
    serviceId: row.serviceId as string,
    serviceName: row.serviceName as string,
    bookingCount: Number(row.bookingCount),
    revenue: Number(row.revenue),
  } as BookingsByServiceRow))
}

export type BookingsByProviderRow = {
  providerId: string
  providerName: string
  bookingCount: number
  revenue: number
}

export async function getBookingsByProvider(
  dateFrom: Date,
  dateTo: Date,
): Promise<BookingsByProviderRow[]> {
  const result = await db.execute(sql`
    SELECT
      "booking"."provider_id"                       AS "providerId",
      "provider"."name"                              AS "providerName",
      count(*)::int                                  AS "bookingCount",
      COALESCE(SUM(${REVENUE_CASE}), 0)::numeric     AS "revenue"
    FROM "booking"
    INNER JOIN "service"  ON "service"."id"  = "booking"."service_id"
    INNER JOIN "provider" ON "provider"."id" = "booking"."provider_id"
    WHERE "booking"."created_at" >= ${dateFrom}
      AND "booking"."created_at" <= ${dateTo}
    GROUP BY "booking"."provider_id", "provider"."name"
    ORDER BY "bookingCount" DESC, "revenue" DESC
  `)

  const rows = result.rows as Array<Record<string, unknown>>
  return rows.map((row) => ({
    providerId: row.providerId as string,
    providerName: row.providerName as string,
    bookingCount: Number(row.bookingCount),
    revenue: Number(row.revenue),
  } as BookingsByProviderRow))
}

export type BookingsByStatusRow = {
  status: string
  count: number
}

export async function getBookingsByStatus(
  dateFrom: Date,
  dateTo: Date,
): Promise<BookingsByStatusRow[]> {
  const result = await db.execute(sql`
    SELECT
      "booking"."status" AS "status",
      count(*)::int       AS "count"
    FROM "booking"
    WHERE "booking"."created_at" >= ${dateFrom}
      AND "booking"."created_at" <= ${dateTo}
    GROUP BY "booking"."status"
    ORDER BY "count" DESC
  `)

  const rows = result.rows as Array<Record<string, unknown>>
  return rows.map((row) => ({
    status: row.status as string,
    count: Number(row.count),
  } as BookingsByStatusRow))
}
