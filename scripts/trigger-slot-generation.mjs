import "dotenv/config"

const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
const secret = process.env.CRON_SECRET

if (!secret) {
  console.error("[cron:slots] CRON_SECRET is not set — add it to your .env")
  process.exit(1)
}

const url = `${base}/api/cron/generate-slots`
console.log(`[cron:slots] Triggering ${url}`)

try {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)
  const res = await fetch(url, {
    method: "GET",
    headers: { authorization: `Bearer ${secret}` },
    signal: controller.signal,
  })
  clearTimeout(timeout)
  const body = await res.text()
  console.log(`[cron:slots] Response [${res.status}]: ${body}`)
  if (!res.ok) process.exit(1)
} catch (err) {
  console.error(
    `[cron:slots] Request failed (is the dev server running?): ${
      err instanceof Error ? err.message : String(err)
    }`,
  )
  process.exit(1)
}
