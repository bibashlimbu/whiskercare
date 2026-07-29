import { randomBytes } from "crypto"

export function generateOrderNumber(): string {
  const year = new Date().getFullYear()
  const suffix = randomBytes(4)
    .toString("base64url")
    .toUpperCase()
    .slice(0, 8)
  return `WCH-${year}-${suffix}`
}
