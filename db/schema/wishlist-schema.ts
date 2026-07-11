import { relations } from "drizzle-orm"
import { index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { user } from "./auth-schema"
import { product } from "./product-schema"

export const wishlistItem = pgTable(
  "wishlist_item",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("wishlistItem_userId_idx").on(table.userId),
    index("wishlistItem_productId_idx").on(table.productId),
    uniqueIndex("wishlistItem_userId_productId_idx").on(table.userId, table.productId),
  ],
)

export const wishlistItemRelations = relations(wishlistItem, ({ one }) => ({
  user: one(user, {
    fields: [wishlistItem.userId],
    references: [user.id],
  }),
  product: one(product, {
    fields: [wishlistItem.productId],
    references: [product.id],
  }),
}))
