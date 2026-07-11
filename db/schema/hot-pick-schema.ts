import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  integer,
  pgTable,
  uniqueIndex,
  text,
  timestamp,
} from "drizzle-orm/pg-core"
import { product } from "./product-schema"

export const hotPick = pgTable(
  "hot_pick",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    label: text("label"),
    note: text("note"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("hot_pick_product_id_idx").on(table.productId),
    index("hot_pick_position_idx").on(table.position),
  ],
)

export const hotPickRelations = relations(hotPick, ({ one }) => ({
  product: one(product, {
    fields: [hotPick.productId],
    references: [product.id],
  }),
}))
