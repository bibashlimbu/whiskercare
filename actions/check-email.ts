"use server"



// LIVE GITHUB BLOCKLIST (refreshes on every server restart)
// Source: https://github.com/disposable-email-domains/disposable-email-domains
const GITHUB_LIST_URL =
    "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/master/disposable_email_blocklist.conf"

// Supplement for domains we discover that aren't in the blocklist yet
const SUPPLEMENT: string[] = [
    "fivejm.com", // caught in testing but not yet in main blocklist
]

let blocklistPromise: Promise<Set<string>> | null = null

async function loadBlocklist(): Promise<Set<string>> {
    const set = new Set<string>(SUPPLEMENT.map((d) => d.toLowerCase()))

    try {
        const res = await fetch(GITHUB_LIST_URL, {
            signal: AbortSignal.timeout(10_000),
        })
        const text = await res.text()
        const lines = text
            .split("\n")
            .map((l) => l.trim().toLowerCase())
            .filter(Boolean)
        for (const domain of lines) {
            set.add(domain)
        }
    } catch (err) {
        // If GitHub is unreachable, fall back to the npm package
        try {
            const mod = await import("disposable-email-domains") as { default: string[] }
            const npmList = mod.default
            for (const domain of npmList) {
                set.add(domain.toLowerCase())
            }
            console.warn("[check-email] Falling back to npm disposable-email-domains package")
        } catch {
            console.error("[check-email] Failed to load any disposable domain blocklist", err)
        }
    }

    return set
}

function getBlocklist(): Promise<Set<string>> {
    if (!blocklistPromise) {
        blocklistPromise = loadBlocklist()
    }
    return blocklistPromise
}

const DNS_API = "https://dns.google/resolve"

async function domainHasRecords(domain: string, type: "MX" | "A" | "AAAA"): Promise<boolean> {
    try {
        const res = await fetch(`${DNS_API}?name=${encodeURIComponent(domain)}&type=${type}`, {
            signal: AbortSignal.timeout(5_000),
        })
        const data = (await res.json()) as { Status: number; Answer?: unknown[] }
        return data.Status === 0 && (data.Answer?.length ?? 0) > 0
    } catch {
        return true
    }
}

async function domainHasMailServer(domain: string): Promise<boolean> {
    if (await domainHasRecords(domain, "MX")) return true
    if (await domainHasRecords(domain, "A")) return true
    if (await domainHasRecords(domain, "AAAA")) return true
    return false
}

export async function checkEmailAvailability(email: string) {
    const cleaned = email.toLowerCase().trim()
    const domain = cleaned.split("@")[1]

    if (domain) {
        const blocklist = await getBlocklist()
        if (blocklist.has(domain.toLowerCase())) {
            return { available: false, reason: "disposable" }
        }

        const hasMail = await domainHasMailServer(domain)
        if (!hasMail) {
            return { available: false, reason: "invalid" }
        }
    }

    return { available: true }
}