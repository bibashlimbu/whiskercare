import { and, count, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm"

import { db } from "@/db"
import { order, orderItem, orderNote, user } from "@/db/schema"

export type OrderWithItems = {
  id: string
  orderNumber: string
  userId: string | null
  guestName: string | null
  guestEmail: string | null
  guestPhone: string | null
  status: "pending_payment" | "confirmed" | "shipped" | "cancelled" | "completed"
  subtotal: string
  shippingCost: string
  totalAmount: string
  shippingAddress: string | null
  billingAddress: string | null
  paymentMode: "upfront" | "pay_on_delivery"
  sourceCartId: string | null
  transactionRef: string | null
  refundStatus: "not_applicable" | "pending_manual" | "processed" | "failed"
  notes: string | null
  trackingNumber: string | null
  carrierName: string | null
  shippedAt: Date | null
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

export type AdminOrderRow = {
  id: string
  orderNumber: string
  userId: string | null
  guestName: string | null
  guestEmail: string | null
  guestPhone: string | null
  status: "pending_payment" | "confirmed" | "shipped" | "cancelled" | "completed"
  paymentMode: "upfront" | "pay_on_delivery"
  transactionRef: string | null
  refundStatus: "not_applicable" | "pending_manual" | "processed" | "failed"
  subtotal: string
  shippingCost: string
  totalAmount: string
  shippingAddress: string | null
  trackingNumber: string | null
  carrierName: string | null
  shippedAt: Date | null
  createdAt: Date
  customerName: string
  customerEmail: string | null
  customerType: "guest" | "account"
  itemCount: number
  isStuckPending: boolean
}

export type AdminOrderItem = {
  id: string
  productName: string
  variantName: string | null
  quantity: number
  unitPrice: string
  totalPrice: string
}

export type OrderNote = {
  id: string
  orderId: string
  authorId: string | null
  authorNameSnapshot: string | null
  note: string
  createdAt: Date
}

export type AdminOrderDetail = AdminOrderRow & {
  items: AdminOrderItem[]
  billingAddress: string | null
  notes: string | null
  internalNotes: OrderNote[]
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

export async function getOrderByNumber(orderNumber: string): Promise<OrderWithItems | null> {
  const [row] = await db
    .select()
    .from(order)
    .where(eq(order.orderNumber, orderNumber))
    .limit(1)

  if (!row) return null

  const items = await db
    .select()
    .from(orderItem)
    .where(eq(orderItem.orderId, row.id))

  return { ...row, items }
}

export type OrdersPaginatedResult = {
  orders: OrderWithItems[]
  total: number
  totalPages: number
  page: number
}

export async function getOrdersByUserId(
  userId: string,
  { page = 1, pageSize = 5 }: { page?: number; pageSize?: number } = {},
): Promise<OrdersPaginatedResult> {
  const countRows = await db
    .select({ count: sql<number>`count(*)` })
    .from(order)
    .where(eq(order.userId, userId))

  const total = Number(countRows[0]?.count ?? 0)
  const totalPages = Math.ceil(total / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const offset = (safePage - 1) * pageSize

  const rows = await db
    .select()
    .from(order)
    .where(eq(order.userId, userId))
    .orderBy(sql`${order.createdAt} DESC`)
    .limit(pageSize)
    .offset(offset)

  const ordersWithItems = await Promise.all(
    rows.map(async (row) => {
      const items = await db
        .select()
        .from(orderItem)
        .where(eq(orderItem.orderId, row.id))
      return { ...row, items }
    }),
  )

  return { orders: ordersWithItems, total, totalPages, page: safePage }
}

export async function findOrderByNumberAndEmail(
  orderNumber: string,
  email: string,
): Promise<OrderWithItems | null> {
  const normalized = email.toLowerCase().trim()
  const num = orderNumber.trim()

  const [row] = await db
    .select()
    .from(order)
    .leftJoin(user, eq(order.userId, user.id))
    .where(
      and(
        eq(order.orderNumber, num),
        or(
          eq(order.guestEmail, normalized),
          eq(user.email, normalized),
        ),
      ),
    )
    .limit(1)

  if (!row?.order) return null

  const items = await db
    .select()
    .from(orderItem)
    .where(eq(orderItem.orderId, row.order.id))

  return { ...row.order, items }
}

export async function getOrderNotes(orderId: string): Promise<OrderNote[]> {
  return db
    .select({
      id: orderNote.id,
      orderId: orderNote.orderId,
      authorId: orderNote.authorId,
      authorNameSnapshot: orderNote.authorNameSnapshot,
      note: orderNote.note,
      createdAt: orderNote.createdAt,
    })
    .from(orderNote)
    .where(eq(orderNote.orderId, orderId))
    .orderBy(desc(orderNote.createdAt))
}

export async function getOrdersForAdmin({
  status,
  paymentMode,
  dateFrom,
  dateTo,
  search,
  page = 1,
  pageSize = 10,
}: {
  status?: string
  paymentMode?: string
  dateFrom?: string
  dateTo?: string
  search?: string
  page?: number
  pageSize?: number
} = {}) {
  const conditions = []

  if (status) {
    conditions.push(eq(order.status, status as AdminOrderRow["status"]))
  }
  if (paymentMode) {
    conditions.push(eq(order.paymentMode, paymentMode as AdminOrderRow["paymentMode"]))
  }
  if (dateFrom) {
    const from = new Date(dateFrom + "T00:00:00")
    conditions.push(gte(order.createdAt, from))
  }
  if (dateTo) {
    const to = new Date(dateTo + "T23:59:59.999")
    conditions.push(lte(order.createdAt, to))
  }
  if (search) {
    const q = `%${search.trim()}%`
    conditions.push(
      or(
        ilike(order.orderNumber, q),
        ilike(order.guestName, q),
        ilike(order.guestEmail, q),
        ilike(user.name, q),
        ilike(user.email, q),
      ),
    )
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined

  const countRows = await db
    .select({ count: sql<number>`count(distinct ${order.id})` })
    .from(order)
    .leftJoin(user, eq(order.userId, user.id))
    .where(where)

  const total = Number(countRows[0]?.count ?? 0)
  const totalPages = Math.ceil(total / pageSize)
  const safePage = totalPages > 0 ? Math.min(Math.max(page, 1), totalPages) : 1
  const offset = (safePage - 1) * pageSize

  const rows = await db
    .select({
      order: order,
      userName: user.name,
      userEmail: user.email,
    })
    .from(order)
    .leftJoin(user, eq(order.userId, user.id))
    .where(where)
    .orderBy(desc(order.createdAt))
    .limit(pageSize)
    .offset(offset)

  if (rows.length === 0) {
    return {
      orders: [] satisfies AdminOrderRow[],
      total,
      totalPages,
      page: safePage,
      pageSize,
    }
  }

  const now = Date.now()
  const STUCK_PENDING_HOURS = 24

  const orderIds = rows.map((r) => r.order.id)

  const itemCountRows = await db
    .select({
      orderId: orderItem.orderId,
      count: sql<number>`count(*)::int`,
    })
    .from(orderItem)
    .where(inArray(orderItem.orderId, orderIds))
    .groupBy(orderItem.orderId)

  const itemCountMap = new Map<string, number>(
    itemCountRows.map((r) => [r.orderId, r.count]),
  )

  return {
    orders: rows.map((r) => {
      const hoursSinceCreation =
        (now - new Date(r.order.createdAt).getTime()) / (1000 * 60 * 60)
      return {
        id: r.order.id,
        orderNumber: r.order.orderNumber,
        userId: r.order.userId,
        guestName: r.order.guestName,
        guestEmail: r.order.guestEmail,
        guestPhone: r.order.guestPhone,
        status: r.order.status,
        paymentMode: r.order.paymentMode,
        transactionRef: r.order.transactionRef,
        refundStatus: r.order.refundStatus,
        subtotal: r.order.subtotal,
        shippingCost: r.order.shippingCost,
        totalAmount: r.order.totalAmount,
        shippingAddress: r.order.shippingAddress,
        trackingNumber: r.order.trackingNumber,
        carrierName: r.order.carrierName,
        shippedAt: r.order.shippedAt,
        createdAt: r.order.createdAt,
        customerName: r.order.guestName ?? r.userName ?? "—",
        customerEmail: r.order.guestEmail ?? r.userEmail,
        customerType: r.order.userId ? ("account" as const) : ("guest" as const),
        itemCount: itemCountMap.get(r.order.id) ?? 0,
        isStuckPending:
          r.order.status === "pending_payment" &&
          hoursSinceCreation > STUCK_PENDING_HOURS,
      }
    }) satisfies AdminOrderRow[],
    total,
    totalPages,
    page: safePage,
    pageSize,
  }
}

export async function getOrderDetailForAdmin(
  orderId: string,
): Promise<AdminOrderDetail | null> {
  const [row] = await db
    .select({
      order: order,
      userName: user.name,
      userEmail: user.email,
    })
    .from(order)
    .leftJoin(user, eq(order.userId, user.id))
    .where(eq(order.id, orderId))
    .limit(1)

  if (!row) return null

  const items = await db
    .select({
      id: orderItem.id,
      productName: orderItem.productName,
      variantName: orderItem.variantName,
      quantity: orderItem.quantity,
      unitPrice: orderItem.unitPrice,
      totalPrice: orderItem.totalPrice,
    })
    .from(orderItem)
    .where(eq(orderItem.orderId, orderId))

  const hoursSinceCreation =
    (Date.now() - new Date(row.order.createdAt).getTime()) / (1000 * 60 * 60)

  const internalNotes = await getOrderNotes(orderId)

  return {
    id: row.order.id,
    orderNumber: row.order.orderNumber,
    userId: row.order.userId,
    guestName: row.order.guestName,
    guestEmail: row.order.guestEmail,
    guestPhone: row.order.guestPhone,
    status: row.order.status,
    paymentMode: row.order.paymentMode,
    transactionRef: row.order.transactionRef,
    refundStatus: row.order.refundStatus,
    subtotal: row.order.subtotal,
    shippingCost: row.order.shippingCost,
    totalAmount: row.order.totalAmount,
    shippingAddress: row.order.shippingAddress,
    trackingNumber: row.order.trackingNumber,
    carrierName: row.order.carrierName,
    shippedAt: row.order.shippedAt,
    createdAt: row.order.createdAt,
    customerName: row.order.guestName ?? row.userName ?? "—",
    customerEmail: row.order.guestEmail ?? row.userEmail,
    customerType: row.order.userId
      ? ("account" as const)
      : ("guest" as const),
    itemCount: items.length,
    isStuckPending:
      row.order.status === "pending_payment" && hoursSinceCreation > 24,
    items,
    billingAddress: row.order.billingAddress,
    notes: row.order.notes,
    internalNotes,
  } satisfies AdminOrderDetail
}

export async function hasCompletedOrderForUser(
  userId: string,
  productId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ c: count() })
    .from(order)
    .innerJoin(orderItem, eq(order.id, orderItem.orderId))
    .where(
      and(
        eq(order.userId, userId),
        eq(orderItem.productId, productId),
        eq(order.status, "completed"),
      ),
    )
    .limit(1)

  return Number(row?.c ?? 0) > 0
}
