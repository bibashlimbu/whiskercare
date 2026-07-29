import { relations, sql } from "drizzle-orm"
import { check, index, integer, jsonb, numeric, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { user } from "./auth-schema"
import { product, productVariant } from "./product-schema"

export const cart = pgTable(
  "cart",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    guestSessionId: text("guest_session_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("cart_userId_idx").on(table.userId),
    index("cart_guestSessionId_idx").on(table.guestSessionId),
    uniqueIndex("cart_userId_not_null_idx").on(table.userId).where(sql`${table.userId} IS NOT NULL`),
    check("cart_identity_check", sql`(${table.userId} IS NOT NULL) <> (${table.guestSessionId} IS NOT NULL)`),
  ],
)

export const cartItem = pgTable(
  "cart_item",
  {
    id: text("id").primaryKey(),
    cartId: text("cart_id")
      .notNull()
      .references(() => cart.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    variantId: text("variant_id").references(() => productVariant.id, { onDelete: "cascade" }),
    quantity: integer("quantity").default(1).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("cartItem_cartId_idx").on(table.cartId),
    index("cartItem_productId_idx").on(table.productId),
    uniqueIndex("cartItem_cartId_productId_variantId_idx").on(
      table.cartId,
      table.productId,
      table.variantId,
    ),
  ],
)

export const order = pgTable(
  "order",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    userId: text("user_id")
      .references(() => user.id, { onDelete: "set null" }),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    guestPhone: text("guest_phone"),
    status: text("status")
      .$type<"pending_payment" | "confirmed" | "shipped" | "cancelled" | "completed">()
      .default("pending_payment")
      .notNull(),
    subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
    shippingCost: numeric("shipping_cost", { precision: 10, scale: 2 }).notNull(),
    totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
    shippingAddress: text("shipping_address"),
    billingAddress: text("billing_address"),
    paymentMode: text("payment_mode")
      .$type<"upfront" | "pay_on_delivery">()
      .notNull(),
    sourceCartId: text("source_cart_id"),
    transactionRef: text("transaction_ref"),
    refundStatus: text("refund_status")
      .$type<"not_applicable" | "pending_manual" | "processed" | "failed">()
      .notNull()
      .default("not_applicable"),
    notes: text("notes"),
    trackingNumber: text("tracking_number"),
    carrierName: text("carrier_name"),
    shippedAt: timestamp("shipped_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("order_userId_idx").on(table.userId)],
)

export const orderItem = pgTable(
  "order_item",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "restrict" }),
    variantId: text("variant_id").references(() => productVariant.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    variantName: text("variant_name"),
    quantity: integer("quantity").default(1).notNull(),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
    totalPrice: numeric("total_price", { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("orderItem_orderId_idx").on(table.orderId),
    index("orderItem_productId_idx").on(table.productId),
  ],
)

export const orderPayment = pgTable(
  "order_payment",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    gateway: text("gateway"),
    transactionRef: text("transaction_ref").notNull(),
    status: text("status").default("initiated").notNull(),
    amount: text("amount"),
    currency: text("currency"),
    gatewayMetadata: jsonb("gateway_metadata"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("orderPayment_orderId_idx").on(table.orderId),
    uniqueIndex("orderPayment_transactionRef_idx").on(table.transactionRef),
  ],
)

export const orderNote = pgTable(
  "order_note",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, {
      onDelete: "set null",
    }),
    authorNameSnapshot: text("author_name_snapshot"),
    note: text("note").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("orderNote_orderId_idx").on(table.orderId)],
)

// --- Relations ---

export const cartRelations = relations(cart, ({ one, many }) => ({
  user: one(user, {
    fields: [cart.userId],
    references: [user.id],
  }),
  items: many(cartItem),
}))

export const cartItemRelations = relations(cartItem, ({ one }) => ({
  cart: one(cart, {
    fields: [cartItem.cartId],
    references: [cart.id],
  }),
  product: one(product, {
    fields: [cartItem.productId],
    references: [product.id],
  }),
  variant: one(productVariant, {
    fields: [cartItem.variantId],
    references: [productVariant.id],
  }),
}))

export const orderRelations = relations(order, ({ one, many }) => ({
  user: one(user, {
    fields: [order.userId],
    references: [user.id],
  }),
  items: many(orderItem),
  payments: many(orderPayment),
  notes: many(orderNote),
}))

export const orderItemRelations = relations(orderItem, ({ one }) => ({
  order: one(order, {
    fields: [orderItem.orderId],
    references: [order.id],
  }),
  product: one(product, {
    fields: [orderItem.productId],
    references: [product.id],
  }),
  variant: one(productVariant, {
    fields: [orderItem.variantId],
    references: [productVariant.id],
  }),
}))

export const orderPaymentRelations = relations(orderPayment, ({ one }) => ({
  order: one(order, {
    fields: [orderPayment.orderId],
    references: [order.id],
  }),
}))

export const orderNoteRelations = relations(orderNote, ({ one }) => ({
  order: one(order, {
    fields: [orderNote.orderId],
    references: [order.id],
  }),
  author: one(user, {
    fields: [orderNote.authorId],
    references: [user.id],
  }),
}))
