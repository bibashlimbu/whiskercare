import { EsewaGateway } from "./esewa-gateway"
import type { PaymentGateway } from "./gateway"

export function getActivePaymentGateway(): PaymentGateway {
  const gateway = process.env.PAYMENT_GATEWAY
  switch (gateway) {
    case "esewa":
      return new EsewaGateway()
    default:
      throw new Error(
        `Unknown or unset PAYMENT_GATEWAY: "${gateway}". Set it to "esewa" (or configure a gateway later).`,
      )
  }
}
