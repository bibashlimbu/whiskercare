import { relations } from "drizzle-orm"
import { index, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core"

import { user } from "./auth-schema"
import { product } from "./product-schema"

export const recentlyViewed = pgTable(
  "recently_viewed",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    viewedAt: timestamp("viewed_at").defaultNow().notNull(),
  },
  (table) => ({
    uniqueUserProduct: unique("recently_viewed_user_product_unique").on(table.userId, table.productId),
    userViewedAtIdx: index("recently_viewed_user_viewed_at_idx").on(table.userId, table.viewedAt),
  }),
)

export const recentlyViewedRelations = relations(recentlyViewed, ({ one }) => ({
  product: one(product, {
    fields: [recentlyViewed.productId],
    references: [product.id],
  }),
}))
