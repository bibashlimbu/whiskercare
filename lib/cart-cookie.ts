import { cookies } from "next/headers"

export const GUEST_CART_COOKIE = "wch_guest_cart"
const COOKIE_MAX_AGE = 90 * 24 * 60 * 60 // 90 days in seconds

export async function getGuestSessionId(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(GUEST_CART_COOKIE)?.value ?? null
}

export async function ensureGuestSessionId(): Promise<string> {
  const existing = await getGuestSessionId()
  if (existing) return existing

  const id = crypto.randomUUID()
  const cookieStore = await cookies()
  cookieStore.set(GUEST_CART_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  })
  return id
}

export async function clearGuestSessionCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(GUEST_CART_COOKIE)
}
