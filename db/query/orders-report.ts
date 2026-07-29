import { sql } from "drizzle-orm"

import { db } from "@/db"

type DateRange = { from: Date; to: Date }

function rangeFilters(
  table: string,
  range: DateRange,
) {
  return sql`${sql.raw(`"${table}"."created_at"`)} >= ${range.from} AND ${sql.raw(`"${table}"."created_at"`)} <= ${range.to}`
}

// ------------------------------------------------------------------
// Summary
// ------------------------------------------------------------------

export type OrderReportSummary = {
  totalOrders: number
  completedOrders: number
  cancelledOrders: number
  totalRevenue: number
  cancellationRate: number
}

export async function getOrderReportSummary(
  range: DateRange,
): Promise<OrderReportSummary> {
  const result = await db.execute(sql`
    WITH order_revenue AS (
      SELECT
        "o"."id",
        "o"."status",
        COALESCE(
          (SELECT SUM("oi"."unit_price"::numeric * "oi"."quantity")
           FROM "order_item" "oi"
           WHERE "oi"."order_id" = "o"."id"),
          0
        )::numeric AS "rev"
      FROM "order" "o"
      WHERE ${rangeFilters("o", range)}
    )
    SELECT
      count(*)::int AS "totalOrders",
      count(*) FILTER (WHERE "status" = 'completed')::int AS "completedOrders",
      count(*) FILTER (WHERE "status" = 'cancelled')::int AS "cancelledOrders",
      COALESCE(SUM("rev"), 0)::numeric AS "totalRevenue",
      CASE
        WHEN count(*) > 0
        THEN ROUND(count(*) FILTER (WHERE "status" = 'cancelled')::numeric / count(*) * 100, 1)
        ELSE 0
      END::numeric AS "cancellationRate"
    FROM order_revenue
  `)

  const row = result.rows[0] as Record<string, unknown> | undefined
  return {
    totalOrders: Number(row?.totalOrders ?? 0),
    completedOrders: Number(row?.completedOrders ?? 0),
    cancelledOrders: Number(row?.cancelledOrders ?? 0),
    totalRevenue: Number(row?.totalRevenue ?? 0),
    cancellationRate: Number(row?.cancellationRate ?? 0),
  }
}

// ------------------------------------------------------------------
// By status
// ------------------------------------------------------------------

export type OrdersByStatusRow = {
  status: string
  count: number
}

export async function getOrdersByStatus(
  range: DateRange,
): Promise<OrdersByStatusRow[]> {
  const result = await db.execute(sql`
    SELECT
      "o"."status" AS "status",
      count(*)::int  AS "count"
    FROM "order" "o"
    WHERE ${rangeFilters("o", range)}
    GROUP BY "o"."status"
    ORDER BY "count" DESC
  `)

  const rows = result.rows as Array<Record<string, unknown>>
  return rows.map((row) => ({
    status: row.status as string,
    count: Number(row.count),
  }))
}

// ------------------------------------------------------------------
// Top products
// ------------------------------------------------------------------

export type TopProductRow = {
  productId: string
  productName: string
  unitsSold: number
  revenue: number
}

export async function getTopProducts(
  range: DateRange,
  limit = 20,
): Promise<TopProductRow[]> {
  const result = await db.execute(sql`
    SELECT
      "oi"."product_id"                                AS "productId",
      "oi"."product_name"                              AS "productName",
      SUM("oi"."quantity")::int                        AS "unitsSold",
      COALESCE(SUM("oi"."unit_price"::numeric * "oi"."quantity"), 0)::numeric AS "revenue"
    FROM "order_item" "oi"
    INNER JOIN "order" "o" ON "o"."id" = "oi"."order_id"
    WHERE ${rangeFilters("o", range)}
      AND "o"."status" IN ('confirmed', 'shipped', 'completed')
    GROUP BY "oi"."product_id", "oi"."product_name"
    ORDER BY "revenue" DESC, "unitsSold" DESC
    LIMIT ${limit}
  `)

  const rows = result.rows as Array<Record<string, unknown>>
  return rows.map((row) => ({
    productId: row.productId as string,
    productName: row.productName as string,
    unitsSold: Number(row.unitsSold),
    revenue: Number(row.revenue),
  }))
}

// ------------------------------------------------------------------
// By payment mode
// ------------------------------------------------------------------

export type OrdersByPaymentModeRow = {
  paymentMode: string
  count: number
  revenue: number
}

export async function getOrdersByPaymentMode(
  range: DateRange,
): Promise<OrdersByPaymentModeRow[]> {
  const result = await db.execute(sql`
    WITH order_revenue AS (
      SELECT
        "o"."id",
        "o"."payment_mode",
        COALESCE(
          (SELECT SUM("oi"."unit_price"::numeric * "oi"."quantity")
           FROM "order_item" "oi"
           WHERE "oi"."order_id" = "o"."id"),
          0
        )::numeric AS "rev"
      FROM "order" "o"
      WHERE ${rangeFilters("o", range)}
    )
    SELECT
      "payment_mode" AS "paymentMode",
      count(*)::int  AS "count",
      COALESCE(SUM("rev"), 0)::numeric AS "revenue"
    FROM order_revenue
    GROUP BY "payment_mode"
  `)

  const rows = result.rows as Array<Record<string, unknown>>
  return rows.map((row) => ({
    paymentMode: row.paymentMode as string,
    count: Number(row.count),
    revenue: Number(row.revenue),
  }))
}
