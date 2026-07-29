/**
 * Shared appointment-time formatter.
 *
 * All customer-facing booking times are rendered through this helper so they
 * reflect the business timezone consistently (the server may run in a different
 * zone). Defaults to Asia/Kathmandu (Nepal) when BUSINESS_TZ is unset.
 */

const BUSINESS_TZ = process.env.BUSINESS_TZ || "Asia/Kathmandu"

export function formatAppointment(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: BUSINESS_TZ,
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export function formatAppointmentTime(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: BUSINESS_TZ,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}
