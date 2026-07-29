import { relations } from "drizzle-orm"
import { boolean, foreignKey, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { category } from "./product-schema"

export const navItem = pgTable(
  "nav_item",
  {
    id: text("id").primaryKey(),
    label: text("label").notNull(),
    linkType: text("link_type")
      .$type<"category" | "page" | "external">()
      .notNull()
      .default("category"),
    categoryId: text("category_id").references(() => category.id, {
      onDelete: "set null",
    }),
    customUrl: text("custom_url"),
    columnGroup: text("column_group"),
    badge: text("badge"),
    parentId: text("parent_id"),
    position: integer("position").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => ({
    parentFk: foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
    }).onDelete("cascade"),
    parentIdIdx: index("nav_item_parent_id_idx").on(table.parentId),
    parentPositionIdx: index("nav_item_parent_position_idx").on(
      table.parentId,
      table.position,
    ),
  }),
)

export const navItemRelations = relations(navItem, ({ one, many }) => ({
  parent: one(navItem, {
    fields: [navItem.parentId],
    references: [navItem.id],
    relationName: "navChildren",
  }),
  children: many(navItem, { relationName: "navChildren" }),
  category: one(category, {
    fields: [navItem.categoryId],
    references: [category.id],
  }),
}))
