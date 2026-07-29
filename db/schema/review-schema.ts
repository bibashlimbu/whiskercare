import { relations } from "drizzle-orm"
import { index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"
import { product } from "./product-schema"
import { user } from "./auth-schema"
import { reviewImage } from "./review-image-schema"

export const review = pgTable(
  "review",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("review_productId_idx").on(table.productId),
    index("review_rating_idx").on(table.rating),
    index("review_userId_idx").on(table.userId),
    uniqueIndex("review_userId_productId_idx").on(table.userId, table.productId),
  ],
)

export const reviewRelations = relations(review, ({ one, many }) => ({
  product: one(product, {
    fields: [review.productId],
    references: [product.id],
  }),
  user: one(user, {
    fields: [review.userId],
    references: [user.id],
  }),
  images: many(reviewImage),
}))
