type OrderPaymentMode = "upfront" | "pay_on_delivery"

export function formatOrderPaymentMode(
  paymentMode?: OrderPaymentMode | null,
): string {
  switch (paymentMode) {
    case "upfront":
      return "Pay online (eSewa)"
    case "pay_on_delivery":
      return "Pay on delivery"
    default:
      return "—"
  }
}
