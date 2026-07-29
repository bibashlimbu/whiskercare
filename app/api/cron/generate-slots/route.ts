import { generateSlotsForAllProviders } from "@/lib/services/generate-slots"
import { recordSlotGenerationRun } from "@/db/query/services"

/**
 * Scheduled endpoint for automated slot generation.
 * Fires daily via GitHub Actions (see .github/workflows/slot-generation.yml).
 *
 * The 30-day generation window (DAYS_AHEAD = 30 in generate-slots.ts)
 * provides a wide safety margin — even a single missed day never empties
 * availability.
 *
 * Protected by CRON_SECRET (Bearer token).
 * For local testing: add CRON_SECRET to your .env and call with
 *   curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/generate-slots
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  const results = await generateSlotsForAllProviders()
  const entries = Object.entries(results)
  const failures = entries.filter(([, r]) => "error" in r)
  const successes = entries.filter(([, r]) => !("error" in r))

  try {
    await recordSlotGenerationRun({
      successCount: successes.length,
      failureCount: failures.length,
      details: results,
    })
  } catch (e) {
    console.error("[slot-generation] Failed to record run:", e)
  }

  if (failures.length > 0) {
    console.error(
      `[slot-generation] ${failures.length} provider(s) failed during scheduled run`,
      failures,
    )
  }

  return Response.json({ success: failures.length === 0, results })
}
