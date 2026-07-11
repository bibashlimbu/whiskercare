import { relations } from "drizzle-orm"
import { boolean, index, integer, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core"
import { category, product } from "./product-schema"

export const landingSection = pgTable(
  "landing_section",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    slug: text("slug").unique(),
    type: text("type").$type<"manual" | "rule">().notNull().default("manual"),
    displayMode: text("display_mode").$type<"grid" | "carousel">().notNull().default("grid"),
    columns: integer("columns").notNull().default(5),
    position: integer("position").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    productLimit: integer("product_limit").notNull().default(8),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("landing_section_position_idx").on(table.position),
  ],
)

export const landingSectionProduct = pgTable(
  "landing_section_product",
  {
    id: text("id").primaryKey(),
    sectionId: text("section_id")
      .notNull()
      .references(() => landingSection.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
  },
  (table) => [
    unique("landing_section_product_unique").on(table.sectionId, table.productId),
    index("landing_section_product_section_id_idx").on(table.sectionId),
  ],
)

export const landingSectionRule = pgTable(
  "landing_section_rule",
  {
    sectionId: text("section_id")
      .primaryKey()
      .references(() => landingSection.id, { onDelete: "cascade" }),
    categoryId: text("category_id").references(() => category.id, { onDelete: "set null" }),
    brandIds: text("brand_ids").array(),
    minDiscountPercent: integer("min_discount_percent"),
    maxDiscountPercent: integer("max_discount_percent"),
    sortBy: text("sort_by").$type<"discount" | "newest" | "best_selling" | "price_asc">().notNull().default("discount"),
  },
)

export const landingSectionRelations = relations(landingSection, ({ one, many }) => ({
  products: many(landingSectionProduct),
  rule: one(landingSectionRule, {
    fields: [landingSection.id],
    references: [landingSectionRule.sectionId],
  }),
}))

export const landingSectionProductRelations = relations(landingSectionProduct, ({ one }) => ({
  section: one(landingSection, {
    fields: [landingSectionProduct.sectionId],
    references: [landingSection.id],
  }),
  product: one(product, {
    fields: [landingSectionProduct.productId],
    references: [product.id],
  }),
}))

export const landingSectionRuleRelations = relations(landingSectionRule, ({ one }) => ({
  section: one(landingSection, {
    fields: [landingSectionRule.sectionId],
    references: [landingSection.id],
  }),
  category: one(category, {
    fields: [landingSectionRule.categoryId],
    references: [category.id],
  }),
}))
