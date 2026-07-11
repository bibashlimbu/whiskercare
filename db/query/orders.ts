import { eq } from "drizzle-orm"

import { db } from "@/db"
import { order, orderItem } from "@/db/schema"

export type OrderWithItems = {
  id: string
  userId: string
  status: string
  totalAmount: string
  shippingAddress: string | null
  billingAddress: string | null
  paymentMethod: string | null
  paymentStatus: string
  notes: string | null
  createdAt: Date
  updatedAt: Date
  items: {
    id: string
    productId: string
    variantId: string | null
    productName: string
    variantName: string | null
    quantity: number
    unitPrice: string
    totalPrice: string
  }[]
}

export async function getOrderById(orderId: string): Promise<OrderWithItems | null> {
  const [row] = await db
    .select()
    .from(order)
    .where(eq(order.id, orderId))
    .limit(1)

  if (!row) return null

  const items = await db
    .select()
    .from(orderItem)
    .where(eq(orderItem.orderId, orderId))

  return { ...row, items }
}

export async function getOrdersByUserId(userId: string): Promise<OrderWithItems[]> {
  const rows = await db
    .select()
    .from(order)
    .where(eq(order.userId, userId))
    .orderBy(order.createdAt)

  const ordersWithItems = await Promise.all(
    rows.map(async (row) => {
      const items = await db
        .select()
        .from(orderItem)
        .where(eq(orderItem.orderId, row.id))
      return { ...row, items }
    }),
  )

  return ordersWithItems
}
