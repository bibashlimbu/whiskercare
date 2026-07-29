import { relations } from "drizzle-orm"
import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { review } from "./review-schema"

export const reviewImage = pgTable(
  "review_image",
  {
    id: text("id").primaryKey(),
    reviewId: text("review_id")
      .notNull()
      .references(() => review.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("reviewImage_reviewId_idx").on(table.reviewId),
  ],
)

export const reviewImageRelations = relations(reviewImage, ({ one }) => ({
  review: one(review, {
    fields: [reviewImage.reviewId],
    references: [review.id],
  }),
}))
