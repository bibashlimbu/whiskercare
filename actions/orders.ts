"use server"

import { z } from "zod"
import { and, eq, gte, sql } from "drizzle-orm"
import { revalidatePath, revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { cart, cartItem, order, orderItem, orderNote, orderPayment, product, productVariant, user } from "@/db/schema"
import { auth } from "@/lib/auth"
import { placeOrderSchema, findOrderTrackSchema, addOrderNoteSchema, type PlaceOrderInput } from "@/validation/orders"
import { formatZodError } from "@/validation"
import { generateOrderNumber } from "@/lib/orders/order-number"
import { getActivePaymentGateway } from "@/lib/payments/get-gateway"
import { sendEmail } from "@/lib/email"
import { formatCurrency } from "@/lib/format-currency"
import { ensureGuestSessionId } from "@/lib/cart-cookie"
import { findOrderByNumberAndEmail, getOrderById, getOrderDetailForAdmin } from "@/db/query/orders"
import { getShippingCostForDistrict } from "@/db/query/shipping-zones"
import type { AdminOrderDetail, OrderWithItems } from "@/db/query/orders"
import { checkRateLimitDb } from "@/db/query/rate-limit"

export type PlaceOrderResult =
  | { success: true; orderId: string; orderNumber: string; redirectUrl?: string; postData?: Record<string, string> }
  | { success: false; message: string; fieldErrors?: Record<string, string[]> }

export async function placeOrder(raw: PlaceOrderInput): Promise<PlaceOrderResult> {
  // 1. Resolve identity server-side
  const session = await auth.api.getSession({ headers: await headers() })
  const effectiveInput = {
    ...raw,
    userId: session?.user ? (session.user as { id: string }).id : undefined,
    guestName: session?.user ? undefined : raw.guestName,
    guestEmail: session?.user ? undefined : raw.guestEmail,
    guestPhone: session?.user ? undefined : raw.guestPhone,
  }

  // 2. Validate
  const parsed = placeOrderSchema.safeParse(effectiveInput)
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "")
      if (!fieldErrors[field]) fieldErrors[field] = []
      fieldErrors[field].push(issue.message)
    }
    return { success: false, message: "Please fix the errors below", fieldErrors }
  }

  const data = parsed.data
  const orderId = crypto.randomUUID()
  const orderNumber = generateOrderNumber()
  const isUpfront = data.paymentMode === "upfront"
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

  try {
    const result = await db.transaction(async (tx) => {
      // ── Gather line items from cart or buy-now ──────────────────────
      type LineItem = {
        productId: string
        variantId: string | null
        productName: string
        variantName: string | null
        quantity: number
        unitPrice: string
        totalPrice: string
      }

      let lineItems: LineItem[] = []
      let subtotal = 0
      let cartId: string | null = null

      if (data.mode === "cart") {
        // Fetch cart — prefer the explicit cartId from the client, fall back to identity
        let [existingCart] = await tx
          .select()
          .from(cart)
          .where(eq(cart.id, data.cartId!))
          .limit(1)

        if (!existingCart) {
          const identityWhere = data.userId
            ? eq(cart.userId, data.userId)
            : eq(cart.guestSessionId, (await ensureGuestSessionId()))
          ;[existingCart] = await tx.select().from(cart).where(identityWhere).limit(1)
        }

        if (!existingCart) throw new Error("CART_EMPTY")
        cartId = existingCart.id

        const cartItems = await tx
          .select({
            id: cartItem.id,
            productId: cartItem.productId,
            variantId: cartItem.variantId,
            quantity: cartItem.quantity,
            productName: product.name,
            variantName: productVariant.name,
            unitPrice: productVariant.price,
            salePrice: productVariant.salePrice,
          })
          .from(cartItem)
          .innerJoin(product, eq(cartItem.productId, product.id))
          .leftJoin(productVariant, eq(cartItem.variantId, productVariant.id))
          .where(eq(cartItem.cartId, existingCart.id))

        if (cartItems.length === 0) throw new Error("CART_EMPTY")

        lineItems = cartItems.map((item) => {
          const unitPrice = Number(item.salePrice ?? item.unitPrice)
          return {
            productId: item.productId,
            variantId: item.variantId,
            productName: item.productName,
            variantName: item.variantName ?? null,
            quantity: item.quantity,
            unitPrice: String(unitPrice),
            totalPrice: String(unitPrice * item.quantity),
          }
        })
        subtotal = lineItems.reduce((sum, item) => sum + Number(item.totalPrice), 0)
      } else {
        // Buy-now: single item from params
        const [variantRow] = await tx
          .select({
            id: productVariant.id,
            productId: productVariant.productId,
            name: productVariant.name,
            price: productVariant.price,
            salePrice: productVariant.salePrice,
            stockQuantity: productVariant.stockQuantity,
            isActive: productVariant.isActive,
            productName: product.name,
            productActive: product.isActive,
          })
          .from(productVariant)
          .innerJoin(product, eq(productVariant.productId, product.id))
          .where(eq(productVariant.id, data.variantId!))
          .limit(1)

        if (!variantRow) throw new Error("PRODUCT_NOT_FOUND")
        if (!variantRow.isActive || !variantRow.productActive) throw new Error("PRODUCT_UNAVAILABLE")
        if ((variantRow.stockQuantity ?? 0) < data.quantity!) throw new Error("INSUFFICIENT_STOCK")

        const unitPrice = Number(variantRow.salePrice ?? variantRow.price)
        lineItems = [
          {
            productId: variantRow.productId,
            variantId: variantRow.id,
            productName: variantRow.productName,
            variantName: variantRow.name ?? null,
            quantity: data.quantity!,
            unitPrice: String(unitPrice),
            totalPrice: String(unitPrice * data.quantity!),
          },
        ]
        subtotal = unitPrice * data.quantity!
      }

      // ── Compute shipping cost ─────────────────────────────────────
      const district = data.shippingAddress.district?.trim() ?? ""
      const { cost: shippingCost } = await getShippingCostForDistrict(district)
      const totalAmount = subtotal + shippingCost

      // ── Build the full address string ───────────────────────────────
      const addr = data.shippingAddress
      const shippingAddress = [
        addr.fullName,
        addr.streetAddress,
        `${addr.city}, ${addr.district}, ${addr.state} ${addr.pinCode ?? ""}`,
        `Phone: ${addr.phone}`,
        addr.email ? `Email: ${addr.email}` : "",
        addr.notes ? `Notes: ${addr.notes}` : "",
      ]
        .filter(Boolean)
        .join("\n")

      // ── Stock decrement ─────────────────────────────────────────────
      for (const item of lineItems) {
        if (item.variantId) {
          const [variant] = await tx
            .select({ stockQuantity: productVariant.stockQuantity })
            .from(productVariant)
            .where(eq(productVariant.id, item.variantId))
            .for("update")
            .limit(1)

          if (!variant) throw new Error(`Product variant no longer exists for "${item.productName}".`)
          if ((variant.stockQuantity ?? 0) < item.quantity) {
            throw new Error(`Insufficient stock for "${item.variantName ?? item.productName}". Available: ${variant.stockQuantity ?? 0}, requested: ${item.quantity}.`)
          }

          const result = await tx
            .update(productVariant)
            .set({ stockQuantity: sql`${productVariant.stockQuantity} - ${item.quantity}` })
            .where(and(eq(productVariant.id, item.variantId), gte(productVariant.stockQuantity, item.quantity)))

          if (result.rowCount === 0) {
            throw new Error(`Insufficient stock for "${item.variantName ?? item.productName}". Please try again.`)
          }
        }
      }

      // ── Create order row ────────────────────────────────────────────
      const status = isUpfront ? "pending_payment" : "confirmed"
      await tx.insert(order).values({
        id: orderId,
        orderNumber,
        userId: data.userId ?? null,
        guestName: data.guestName ?? null,
        guestEmail: data.guestEmail ?? null,
        guestPhone: data.guestPhone ?? null,
        status,
        subtotal: String(subtotal),
        shippingCost: String(shippingCost),
        totalAmount: String(totalAmount),
        shippingAddress,
        billingAddress: shippingAddress,
        paymentMode: data.paymentMode,
        sourceCartId: data.mode === "cart" ? cartId : null,
        notes: addr.notes ?? null,
      })

      // ── Create order items ──────────────────────────────────────────
      for (const item of lineItems) {
        await tx.insert(orderItem).values({
          id: crypto.randomUUID(),
          orderId,
          productId: item.productId,
          variantId: item.variantId,
          productName: item.productName,
          variantName: item.variantName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        })
      }

      // ── Clear cart (COD only — upfront cart is cleared in eSewa callback on success) ──
      if (data.mode === "cart" && cartId && !isUpfront) {
        await tx.delete(cartItem).where(eq(cartItem.cartId, cartId))
      }

      // ── eSewa gateway initiation ────────────────────────────────────
      if (isUpfront) {
        const gateway = getActivePaymentGateway()
        const initiated = await gateway.initiatePayment({
          bookingId: orderId, // reuse the field name — orderId goes here
          amount: totalAmount,
          currency: "INR",
          customerEmail: data.guestEmail ?? undefined,
          successUrl: `${appUrl}/api/orders/esewa/callback`,
          failureUrl: `${appUrl}/api/orders/esewa/callback?result=failure&ref=${orderId}`,
        })

        await tx.insert(orderPayment).values({
          id: crypto.randomUUID(),
          orderId,
          gateway: "esewa",
          transactionRef: initiated.transactionRef,
          status: "initiated",
          amount: String(totalAmount),
          currency: "INR",
          gatewayMetadata: null,
        })

        await tx
          .update(order)
          .set({ transactionRef: initiated.transactionRef })
          .where(eq(order.id, orderId))

        if (initiated.mode !== "redirect") {
          throw new Error("GATEWAY_REDIRECT_UNAVAILABLE")
        }

        return { redirectUrl: initiated.redirectUrl, postData: initiated.postData }
      }

      return {}
    })

    // ── Post-transaction side effects ───────────────────────────────
    if (isUpfront && result && "redirectUrl" in result) {
      return {
        success: true,
        orderId,
        orderNumber,
        redirectUrl: result.redirectUrl,
        postData: result.postData,
      }
    }

    // COD: confirmed immediately — send email + invalidate cart cache
    await sendOrderConfirmationEmail(orderId)
    if (data.userId) revalidateTag(`orders-${data.userId}`, "hours")
    if (data.userId) revalidateTag(`cart-${data.userId}`, "max")
    revalidateTag("cart", "max")
    revalidatePath("/")

    return { success: true, orderId, orderNumber }
  } catch (error) {
    console.error("placeOrder error:", error)
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to place order",
    }
  }
}

// ── Order tracking lookup ────────────────────────────────────────

export type FindOrderTrackResult =
  | { success: true; orderNumber: string }
  | { success: false; message: string; reason?: "rate_limited" }

export async function findOrderByNumberAndEmailAction(
  email: string,
  orderNumber: string,
): Promise<FindOrderTrackResult> {
  const parsed = findOrderTrackSchema.safeParse({ email, orderNumber })
  if (!parsed.success) {
    return {
      success: false,
      message: "Please enter a valid email and order number.",
    }
  }

  const { email: normalizedEmail, orderNumber: normalizedOrderNumber } = parsed.data

  const h = await headers()
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"

  const rateLimitKeyEmail = `orders/track:email:${normalizedEmail}`
  const rateLimitKeyIp = `orders/track:ip:${ip}`

  const [emailAllowed, ipAllowed] = await Promise.all([
    checkRateLimitDb(rateLimitKeyEmail, 5, 60 * 1000),
    checkRateLimitDb(rateLimitKeyIp, 5, 60 * 1000),
  ])

  if (!emailAllowed || !ipAllowed) {
    return {
      success: false,
      message: "Too many attempts. Please wait a few minutes and try again.",
      reason: "rate_limited",
    }
  }

  const result = await findOrderByNumberAndEmail(normalizedOrderNumber, normalizedEmail)

  if (!result) {
    return {
      success: false,
      message: "No order found matching those details.",
    }
  }

  return {
    success: true,
    orderNumber: result.orderNumber,
  }
}

// ── eSewa callback handler ─────────────────────────────────────────

export async function handleEsewaOrderCallback(
  orderId: string,
  payload: Record<string, unknown>,
): Promise<{ success: boolean; message: string }> {
  try {
    const [existing] = await db
      .select()
      .from(order)
      .where(eq(order.id, orderId))
      .limit(1)

    if (!existing) {
      return { success: false, message: "Order not found" }
    }

    // Idempotent: terminal states are not touched by a replayed callback.
    if (existing.status !== "pending_payment") {
      return {
        success: existing.status === "confirmed",
        message: existing.status === "confirmed" ? "Payment already confirmed" : "Order already finalized",
      }
    }

    const gateway = getActivePaymentGateway()
    const verified = await gateway.verifyPayment({ rawPayload: payload })

    const [storedTxn] = await db
      .select()
      .from(orderPayment)
      .where(eq(orderPayment.orderId, orderId))
      .limit(1)

    if (verified.success) {
      if (
        !storedTxn ||
        verified.transactionRef !== storedTxn.transactionRef ||
        Number(verified.amount ?? 0) !== Number(storedTxn.amount ?? 0) ||
        String(verified.currency ?? "INR") !== String(storedTxn.currency ?? "INR")
      ) {
        return { success: false, message: "Payment verification mismatch" }
      }

      await db.transaction(async (tx) => {
        await tx
          .update(order)
          .set({ status: "confirmed", updatedAt: new Date() })
          .where(and(eq(order.id, orderId), eq(order.status, "pending_payment")))
        await tx
          .update(orderPayment)
          .set({ status: "success", updatedAt: new Date() })
          .where(eq(orderPayment.orderId, orderId))

        // Clear the cart that sourced this order (only on successful payment)
        if (existing.sourceCartId) {
          await tx.delete(cartItem).where(eq(cartItem.cartId, existing.sourceCartId))
        }
      })

      await sendOrderConfirmationEmail(orderId)
      if (existing.sourceCartId) {
        if (existing.userId) revalidateTag(`cart-${existing.userId}`, "max")
        revalidateTag("cart", "max")
      }
      revalidatePath("/")
      return { success: true, message: "Payment confirmed" }
    }

    // Failure: restore stock, cancel order
    await db.transaction(async (tx) => {
      // Restore stock for each item
      const items = await tx.select().from(orderItem).where(eq(orderItem.orderId, orderId))
      for (const item of items) {
        if (item.variantId) {
          await tx
            .update(productVariant)
            .set({ stockQuantity: sql`${productVariant.stockQuantity} + ${item.quantity}` })
            .where(eq(productVariant.id, item.variantId))
        }
      }

      await tx
        .update(order)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(and(eq(order.id, orderId), eq(order.status, "pending_payment")))

      await tx
        .update(orderPayment)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(orderPayment.orderId, orderId))
    })

    revalidatePath("/")
    return { success: false, message: "Payment failed or cancelled" }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Callback failed",
    }
  }
}

// ── Email helper ─────────────────────────────────────────────────

async function sendOrderConfirmationEmail(orderId: string) {
  const [row] = await db
    .select({
      guestEmail: order.guestEmail,
      guestName: order.guestName,
      userId: order.userId,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      shippingAddress: order.shippingAddress,
      paymentMode: order.paymentMode,
    })
    .from(order)
    .where(eq(order.id, orderId))
    .limit(1)

  const items = await db
    .select({
      productName: orderItem.productName,
      variantName: orderItem.variantName,
      quantity: orderItem.quantity,
      totalPrice: orderItem.totalPrice,
    })
    .from(orderItem)
    .where(eq(orderItem.orderId, orderId))

  if (!row) return

  // Resolve email
  let recipient = row.guestEmail
  if (!recipient && row.userId) {
    const [userRow] = await db
      .select({ email: user.email })
      .from(user)
      .where(sql`${user.id} = ${row.userId}`)
      .limit(1)
    recipient = userRow?.email ?? null
  }
  if (!recipient) return

  const lines = [
    `Hi${row.guestName ? ` ${row.guestName}` : ""},`,
    "",
    "Your order is confirmed!",
    "",
    `Order: ${row.orderNumber}`,
    `Total: ${formatCurrency(Number(row.totalAmount), "INR")}`,
    `Payment: ${row.paymentMode === "upfront" ? "Paid online" : "Pay on delivery"}`,
    "",
    "Items:",
    ...items.map((i) => `  ${i.productName}${i.variantName ? ` (${i.variantName})` : ""} × ${i.quantity} — ${formatCurrency(Number(i.totalPrice), "INR")}`),
    "",
    row.shippingAddress ? `Shipping to:\n${row.shippingAddress}` : "",
    "",
    "Thank you for choosing WhiskerCare Hub!",
    "WhiskerCare Team",
  ].filter(Boolean)

  try {
    await sendEmail({
      to: recipient,
      subject: `WhiskerCare Order Confirmed — ${row.orderNumber}`,
      text: lines.join("\n"),
    })
  } catch {
    // Email is best-effort; do not fail the order on email error.
  }
}

// ── Email helper (status change notifications) ─────────────────────

async function sendOrderStatusEmail(
  order: OrderWithItems,
  type: "cancelled" | "shipped" | "completed",
) {
  let recipient = order.guestEmail
  if (!recipient && order.userId) {
    const [userRow] = await db
      .select({ email: user.email })
      .from(user)
      .where(sql`${user.id} = ${order.userId}`)
      .limit(1)
    recipient = userRow?.email ?? null
  }
  if (!recipient) return

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const trackingUrl = `${appUrl}/track-delivery/${order.orderNumber}`

  const customerName = order.guestName
  const greeting = customerName ? `Hi ${customerName},` : "Hi there,"

  let subject: string
  let body: string

  if (type === "cancelled") {
    subject = `WhiskerCare Order Cancelled — ${order.orderNumber}`

    const refundLines: string[] = []
    if (order.refundStatus === "pending_manual") {
      refundLines.push(
        "",
        "A refund is being processed for this order and may take a few business days.",
      )
    } else if (order.refundStatus === "processed") {
      refundLines.push("", "Your refund has been processed.")
    } else if (order.refundStatus === "failed") {
      refundLines.push(
        "",
        "We were unable to process your refund automatically; our team will follow up.",
      )
    }

    body = [
      greeting,
      "",
      "Your order has been cancelled.",
      "",
      `Order: ${order.orderNumber}`,
      `Payment: ${order.paymentMode === "upfront" ? "Paid online" : "Pay on delivery"}`,
      ...refundLines,
      "",
      `View order details: ${trackingUrl}`,
      "",
      "WhiskerCare Team",
    ].join("\n")
  } else if (type === "shipped") {
    subject = `WhiskerCare Order Shipped — ${order.orderNumber}`

    const trackingLines: string[] = []
    if (order.carrierName || order.trackingNumber) {
      trackingLines.push("")
      if (order.carrierName) trackingLines.push(`Carrier: ${order.carrierName}`)
      if (order.trackingNumber) trackingLines.push(`Tracking number: ${order.trackingNumber}`)
    }

    body = [
      greeting,
      "",
      "Your order has been shipped!",
      "",
      `Order: ${order.orderNumber}`,
      ...trackingLines,
      "",
      `View order details: ${trackingUrl}`,
      "",
      "WhiskerCare Team",
    ].join("\n")
  } else {
    subject = `WhiskerCare Order Completed — ${order.orderNumber}`

    body = [
      greeting,
      "",
      "Your order is complete. Thank you for shopping with WhiskerCare Hub!",
      "",
      `Order: ${order.orderNumber}`,
      "",
      `View order details: ${trackingUrl}`,
      "",
      "WhiskerCare Team",
    ].join("\n")
  }

  await sendEmail({ to: recipient, subject, text: body })
}

// ── Admin detail query ──────────────────────────────────────────

export async function getOrderDetailForAdminAction(
  orderId: string,
): Promise<AdminOrderDetail | null> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") return null
  return getOrderDetailForAdmin(orderId)
}

// ── Admin guard ──────────────────────────────────────────────────

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" }
  }
  return { success: true as const }
}

const adminOrderIdSchema = z.string().min(1, "Order ID is required")

// ── Cancel Order (mirrors performBookingCancellation) ───────────

async function performOrderCancellation(
  orderId: string,
): Promise<{ success: boolean; message: string }> {
  const detail = await getOrderById(orderId)
  if (!detail) {
    return { success: false, message: "Order not found" }
  }

  if (detail.status === "cancelled") {
    return { success: false, message: "Order is already cancelled" }
  }
  if (detail.status === "completed") {
    return {
      success: false,
      message:
        "Cannot cancel a completed order. Please contact support if needed.",
    }
  }
  if (detail.status === "shipped") {
    return {
      success: false,
      message:
        "Cannot cancel an order that has already been shipped. Please contact support if needed.",
    }
  }

  const willRefund =
    detail.paymentMode === "upfront" && !!detail.transactionRef
  let refundSuccess = false

  try {
    await db.transaction(async (tx) => {
      // Release stock for each line item that has a variant
      for (const item of detail.items) {
        if (item.variantId) {
          await tx
            .update(productVariant)
            .set({
              stockQuantity: sql`${productVariant.stockQuantity} + ${item.quantity}`,
            })
            .where(eq(productVariant.id, item.variantId))
        }
      }

      // Set status to cancelled, with refund status pre-set
      await tx
        .update(order)
        .set({
          status: "cancelled",
          refundStatus: willRefund ? "pending_manual" : "not_applicable",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(order.id, orderId),
            // Guard against concurrent state changes
            eq(order.status, detail.status),
          ),
        )
    })

    // Best-effort refund outside the transaction (mirrors booking pattern)
    if (willRefund && detail.transactionRef) {
      try {
        const gateway = getActivePaymentGateway()
        const result = await gateway.refundPayment({
          transactionRef: detail.transactionRef,
          amount: Number(detail.totalAmount),
        })

        if (result.success) {
          refundSuccess = true
          await db
            .update(order)
            .set({ refundStatus: "processed", updatedAt: new Date() })
            .where(eq(order.id, orderId))
        }
      } catch {
        // Best-effort: refund attempt failure does NOT block cancellation.
        // refundStatus stays 'pending_manual'.
      }
    }

    revalidatePath("/admin/orders")
    revalidatePath("/track-delivery")
    revalidatePath("/user/orders")

    if (willRefund) {
      return {
        success: true,
        message: refundSuccess
          ? "Order cancelled. Stock released and refund has been processed."
          : "Order cancelled and stock released. This order was paid online — refund could not be processed automatically and needs manual follow-up.",
      }
    }

    return {
      success: true,
      message: "Order cancelled. Stock has been released.",
    }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to cancel order",
    }
  }
}

export async function cancelOrder(
  orderId: string,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = adminOrderIdSchema.safeParse(orderId)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const result = await performOrderCancellation(orderId)

  if (result.success) {
    try {
      const updatedOrder = await getOrderById(orderId)
      if (updatedOrder) {
        await sendOrderStatusEmail(updatedOrder, "cancelled")
      }
    } catch (err) {
      console.error(`[order-email] Failed to send cancellation email for order ${orderId}:`, err)
    }
  }

  return result
}

// ── Mark as Shipped ─────────────────────────────────────────────

const markShippedSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  trackingNumber: z.string().trim().optional(),
  carrierName: z.string().trim().optional(),
})

export async function markOrderShipped(
  orderId: string,
  input: { trackingNumber?: string; carrierName?: string },
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = markShippedSchema.safeParse({ orderId, ...input })
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const detail = await getOrderById(orderId)
  if (!detail) {
    return { success: false, message: "Order not found" }
  }

  if (detail.status !== "confirmed") {
    return {
      success: false,
      message: `Cannot ship a ${detail.status === "pending_payment" ? "pending payment" : detail.status} order. Only confirmed orders can be marked as shipped.`,
    }
  }

  try {
    await db
      .update(order)
      .set({
        status: "shipped",
        shippedAt: new Date(),
        trackingNumber: parsed.data.trackingNumber || null,
        carrierName: parsed.data.carrierName || null,
        updatedAt: new Date(),
      })
      .where(eq(order.id, orderId))

    revalidatePath("/admin/orders")
    revalidatePath("/track-delivery")
    revalidatePath("/user/orders")

    try {
      const updatedOrder = await getOrderById(orderId)
      if (updatedOrder) {
        await sendOrderStatusEmail(updatedOrder, "shipped")
      }
    } catch (err) {
      console.error(`[order-email] Failed to send shipped email for order ${orderId}:`, err)
    }

    return { success: true, message: "Order marked as shipped" }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to mark order as shipped",
    }
  }
}

// ── Mark as Completed ───────────────────────────────────────────

export async function markOrderCompleted(
  orderId: string,
): Promise<{ success: boolean; message: string }> {
  const authCheck = await requireAdmin()
  if (!authCheck.success) return authCheck

  const parsed = adminOrderIdSchema.safeParse(orderId)
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  const detail = await getOrderById(orderId)
  if (!detail) {
    return { success: false, message: "Order not found" }
  }

  if (detail.status !== "confirmed" && detail.status !== "shipped") {
    return {
      success: false,
      message: `Cannot mark a ${detail.status} order as completed. Only confirmed or shipped orders can be completed.`,
    }
  }

  try {
    await db
      .update(order)
      .set({ status: "completed", updatedAt: new Date() })
      .where(eq(order.id, orderId))

    revalidatePath("/admin/orders")
    revalidatePath("/track-delivery")
    revalidatePath("/user/orders")

    try {
      const updatedOrder = await getOrderById(orderId)
      if (updatedOrder) {
        await sendOrderStatusEmail(updatedOrder, "completed")
      }
    } catch (err) {
      console.error(`[order-email] Failed to send completed email for order ${orderId}:`, err)
    }

    return { success: true, message: "Order marked as completed" }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to mark order as completed",
    }
  }
}

// ── Internal Admin Notes ────────────────────────────────────────

export async function addOrderNote(
  orderId: string,
  rawNote: string,
): Promise<{ success: boolean; message: string }> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") {
    return { success: false, message: "Unauthorized" }
  }

  const parsed = addOrderNoteSchema.safeParse({ orderId, note: rawNote })
  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) }
  }

  try {
    await db.insert(orderNote).values({
      id: crypto.randomUUID(),
      orderId,
      authorId: session.user.id,
      authorNameSnapshot: session.user.name,
      note: parsed.data.note,
    })

    revalidatePath("/admin/orders")
    return { success: true, message: "Note added" }
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to add note",
    }
  }
}
