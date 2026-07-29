import { NextRequest, NextResponse } from "next/server"

import { db } from "@/db"
import { booking } from "@/db/schema"
import { eq, or } from "drizzle-orm"
import { handleEsewaBookingCallback } from "@/actions/bookings"

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams

  const requestId = crypto.randomUUID()
  const outcome = params.get("result") ?? "unknown"
  console.error(`[esewa-callback] requestId=${requestId} outcome=${outcome}`)

  const data = params.get("data") ?? ""
  const resultParam = params.get("result")
  const refParam = params.get("ref") ?? ""

  let transactionRef = ""

  // Priority 1: v2 base64 JSON in `data`
  if (data) {
    try {
      const json = Buffer.from(data, "base64").toString("utf-8")
      const parsed = JSON.parse(json) as Record<string, unknown>
      if (typeof parsed.transaction_uuid === "string") {
        transactionRef = parsed.transaction_uuid
      }
    } catch {
      // ignore — verification below will fail safely
    }
  }

  // Priority 2: explicit `ref` query param (failure redirect)
  if (!transactionRef && refParam) {
    transactionRef = refParam
  }

  if (!transactionRef) {
    return NextResponse.redirect(
      new URL("/consult-vet?error=payment", req.nextUrl.origin),
    )
  }

  // Look up by transactionRef first, then by booking ID as fallback.
  const [existing] = await db
    .select({ id: booking.id })
    .from(booking)
    .where(or(
      eq(booking.transactionRef, transactionRef),
      eq(booking.id, transactionRef),
    ))
    .limit(1)

  if (!existing) {
    return NextResponse.redirect(
      new URL("/consult-vet?error=booking", req.nextUrl.origin),
    )
  }

  const payload: Record<string, unknown> = resultParam === "failure"
    ? { status: "CANCELED" }
    : data
      ? { data }
      : {}

  const result = await handleEsewaBookingCallback(existing.id, payload)

  const target =
    result.success
      ? `/consult-vet/confirmation/${existing.id}`
      : `/consult-vet/confirmation/${existing.id}?status=failed`

  return NextResponse.redirect(new URL(target, req.nextUrl.origin))
}
