import { createHmac, randomUUID } from "crypto"

import {
  type InitiatePaymentInput,
  type InitiatePaymentResult,
  type PaymentGateway,
  type VerifyPaymentInput,
  type VerifyPaymentResult,
} from "./gateway"

const ESEWA_TEST_EPay_URL =
  "https://rc-epay.esewa.com.np/api/epay/main/v2/form"
const ESEWA_PROD_EPay_URL = "https://epay.esewa.com.np/api/epay/main/v2/form"

function base64Hmac(secret: string, message: string): string {
  return createHmac("sha256", secret).update(message).digest("base64")
}

function extractRawValue(jsonText: string, field: string): string | null {
  const re = new RegExp(`"${field}"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*"|[^,}\\s]+)`)
  const m = jsonText.match(re)
  if (!m) return null
  let v = m[1]
  if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1)
  return v
}

/**
 * eSewa ePay v2 gateway.
 *
 * Implements the HMAC-SHA256 signature flow with POST form submission
 * and base64 JSON response verification per the official ePay v2 spec.
 * When merchant credentials are not configured it falls back to a local
 * simulated redirect so the booking flow remains fully testable.
 */
export class EsewaGateway implements PaymentGateway {
  private readonly merchantCode: string
  private readonly secretKey: string
  private readonly isConfigured: boolean

  constructor() {
    this.merchantCode = process.env.ESEWA_MERCHANT_CODE ?? ""
    this.secretKey = process.env.ESEWA_SECRET_KEY ?? ""
    this.isConfigured = Boolean(this.merchantCode && this.secretKey)
  }

  async initiatePayment(
    input: InitiatePaymentInput,
  ): Promise<InitiatePaymentResult> {
    const transactionRef = randomUUID()
    const totalAmount = Number(input.amount).toFixed(2)

    if (!this.isConfigured) {
      return {
        mode: "redirect",
        redirectUrl: `/orders/payment/${transactionRef}`,
        transactionRef,
      }
    }

    const productCode = this.merchantCode
    const signedFields = "total_amount,transaction_uuid,product_code"
    const message = `total_amount=${totalAmount},transaction_uuid=${transactionRef},product_code=${productCode}`
    const signature = base64Hmac(this.secretKey, message)

    const postData: Record<string, string> = {
      amount: totalAmount,
      tax_amount: "0",
      total_amount: totalAmount,
      transaction_uuid: transactionRef,
      product_code: productCode,
      product_service_charge: "0",
      product_delivery_charge: "0",
      success_url: input.successUrl,
      failure_url: input.failureUrl,
      signed_field_names: signedFields,
      signature,
    }

    const base =
      process.env.ESEWA_EPay_URL ||
      (process.env.NODE_ENV === "development"
        ? ESEWA_TEST_EPay_URL
        : ESEWA_PROD_EPay_URL)

    return {
      mode: "redirect",
      redirectUrl: base,
      transactionRef,
      postData,
    }
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    const payload = input.rawPayload as Record<string, unknown> | undefined

    // Simulated callback shape: { status: 'SUCCESS' | 'CANCELED', transactionRef, amount, currency }
    // Only honored in development-style simulation (gateway not configured). In
    // production a real eSewa v2 `data` payload with signature verification
    // is required — never trust an unverified SUCCESS status.
    if (
      !this.isConfigured &&
      payload &&
      "status" in payload &&
      !("data" in payload)
    ) {
      const success = String(payload.status) === "SUCCESS"
      return {
        success,
        transactionRef: String(payload.transactionRef ?? ""),
        amount: Number(payload.amount ?? 0),
        currency: String(payload.currency ?? "NPR"),
      }
    }

    // Real eSewa v2 callback: { data: base64(json) }
    if (!this.isConfigured || !payload || !("data" in payload)) {
      return {
        success: false,
        transactionRef: "",
        amount: 0,
        currency: "NPR",
      }
    }

    const dataStr = String(payload.data ?? "")
    if (!dataStr) {
      return {
        success: false,
        transactionRef: "",
        amount: 0,
        currency: "NPR",
      }
    }

    let rawJson: string
    try {
      rawJson = Buffer.from(dataStr, "base64").toString("utf-8")
    } catch {
      return {
        success: false,
        transactionRef: "",
        amount: 0,
        currency: "NPR",
      }
    }

    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(rawJson) as Record<string, unknown>
    } catch {
      return {
        success: false,
        transactionRef: "",
        amount: 0,
        currency: "NPR",
      }
    }

    const status = String(parsed.status ?? "")
    const transactionRef = String(parsed.transaction_uuid ?? "")
    const signedFieldNames = String(parsed.signed_field_names ?? "")
    const signature = String(parsed.signature ?? "")

    const message = signedFieldNames
      .split(",")
      .map((f) => `${f}=${extractRawValue(rawJson, f) ?? ""}`)
      .join(",")

    const expectedSignature = base64Hmac(this.secretKey, message)

    const success =
      status === "COMPLETE" &&
      expectedSignature === signature &&
      transactionRef.length > 0

    return {
      success,
      transactionRef,
      amount: Number(parsed.total_amount ?? 0),
      currency: "NPR",
    }
  }

  async refundPayment(): Promise<{ success: boolean }> {
    return { success: false }
  }
}
