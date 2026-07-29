export type InitiatePaymentInput = {
  bookingId: string
  amount: number
  currency: string
  customerEmail?: string
  successUrl: string
  failureUrl: string
}

export type InitiatePaymentResult =
  | { mode: "redirect"; redirectUrl: string; transactionRef: string; postData?: Record<string, string> }
  | { mode: "client_secret"; clientSecret: string; transactionRef: string }

export type VerifyPaymentInput = {
  rawPayload: unknown
  headers?: Record<string, string>
}

export type VerifyPaymentResult = {
  success: boolean
  transactionRef: string
  amount: number
  currency: string
}

export interface PaymentGateway {
  initiatePayment(
    input: InitiatePaymentInput,
  ): Promise<InitiatePaymentResult>

  verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult>

  refundPayment(input: {
    transactionRef: string
    amount: number
  }): Promise<{ success: boolean }>
}
