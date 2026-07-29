type ServicePaymentMode = "upfront" | "pay_later" | "both"

/**
 * Resolves the customer's actual payment method for a booking.
 *
 * `servicePaymentMode` is the service-level config ("upfront" | "pay_later" | "both").
 * When the service is "both", the customer's choice is stored on the booking as
 * `paymentModeChoice`. We prefer the stored choice and fall back to the service
 * config so pre-backfill / edge rows still render something sensible.
 */
export function formatPaymentMethod(
  paymentModeChoice: "upfront" | "pay_later" | null | undefined,
  servicePaymentMode?: ServicePaymentMode,
): string {
  const effective = paymentModeChoice ?? servicePaymentMode
  switch (effective) {
    case "upfront":
      return "Pay upfront"
    case "pay_later":
      return "Pay at appointment"
    case "both":
      // Legacy bookings created before paymentModeChoice was captured have no
      // explicit choice — "Both" would wrongly imply a real selection.
      return paymentModeChoice ? "Both" : "—"
    default:
      return "—"
  }
}
