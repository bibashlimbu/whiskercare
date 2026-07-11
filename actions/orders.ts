"use server"

import { and, eq, gte, sql } from "drizzle-orm"
import { z } from "zod"
import { revalidateTag } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { cart, cartItem, order, orderItem, product, productVariant } from "@/db/schema"
import { auth } from "@/lib/auth"
import { formatZodError } from "@/validation"

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    throw new Error("Unauthorized")
  }
  return session.user
}

const placeOrderSchema = z.object({
  shippingAddress: z.string().min(1, "Shipping address is required"),
  billingAddress: z.string().optional(),
  notes: z.string().optional(),
})

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>

export async function placeOrder(input: PlaceOrderInput) {
  const parsed = placeOrderSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: formatZodError(parsed.error) }
  }

  const user = await requireUser()

  const [existingCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.userId, user.id))
    .limit(1)

  if (!existingCart) {
    return { success: false as const, message: "Cart is empty" }
  }

  const cartItems = await db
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

  if (cartItems.length === 0) {
    return { success: false as const, message: "Cart is empty" }
  }

  const orderId = crypto.randomUUID()
  const now = new Date()

  const orderItems = cartItems.map((item) => {
    const unitPrice = Number(item.salePrice ?? item.unitPrice)
    return {
      id: crypto.randomUUID(),
      orderId,
      productId: item.productId,
      variantId: item.variantId,
      productName: item.productName,
      variantName: item.variantName ?? null,
      quantity: item.quantity,
      unitPrice: String(unitPrice),
      totalPrice: String(unitPrice * item.quantity),
    }
  })

  const totalAmount = orderItems.reduce(
    (sum, item) => sum + Number(item.totalPrice),
    0,
  )

  try {
    await db.transaction(async (tx) => {
      await tx.insert(order).values({
        id: orderId,
        userId: user.id,
        status: "confirmed",
        totalAmount: String(totalAmount),
        shippingAddress: parsed.data.shippingAddress,
        billingAddress: parsed.data.billingAddress ?? parsed.data.shippingAddress,
        paymentMethod: "cod",
        paymentStatus: "pending",
        notes: parsed.data.notes ?? null,
        createdAt: now,
        updatedAt: now,
      })

      for (const item of orderItems) {
        await tx.insert(orderItem).values(item)

        if (item.variantId) {
          // Lock the variant row so concurrent orders cannot oversell.
          const [variant] = await tx
            .select({ stockQuantity: productVariant.stockQuantity })
            .from(productVariant)
            .where(eq(productVariant.id, item.variantId))
            .for("update")
            .limit(1)

          if (!variant) {
            throw new Error(`Product variant no longer exists for "${item.productName}".`)
          }

          if ((variant.stockQuantity ?? 0) < item.quantity) {
            throw new Error(
              `Insufficient stock for "${item.variantName ?? item.productName}". Available: ${variant.stockQuantity ?? 0}, requested: ${item.quantity}.`,
            )
          }

          // Conditional decrement — only succeeds when stock is still sufficient.
          const result = await tx
            .update(productVariant)
            .set({ stockQuantity: sql`${productVariant.stockQuantity} - ${item.quantity}` })
            .where(and(eq(productVariant.id, item.variantId), gte(productVariant.stockQuantity, item.quantity)))

          if (result.rowCount === 0) {
            throw new Error(
              `Insufficient stock for "${item.variantName ?? item.productName}". Please try again.`,
            )
          }
        }
      }

      await tx.delete(cartItem).where(eq(cartItem.cartId, existingCart.id))
    })

    revalidateTag(`cart-${user.id}`, "hours")
    revalidateTag(`orders-${user.id}`, "hours")

    return { success: true as const, orderId }
  } catch (error) {
    console.error("placeOrder error:", error)
    return {
      success: false as const,
      message: error instanceof Error ? error.message : "Failed to place order",
    }
  }
}
