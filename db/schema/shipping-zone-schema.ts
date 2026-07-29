import { sql } from "drizzle-orm"
import {
  boolean,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core"

export const shippingZone = pgTable(
  "shipping_zone",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    districts: text("districts").array().notNull().default([]),
    rate: numeric("rate", { precision: 10, scale: 2 }).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
)

export const shippingSettings = pgTable(
  "shipping_settings",
  {
    id: text("id").primaryKey(),
    defaultRate: numeric("default_rate", { precision: 10, scale: 2 }).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("shipping_settings_single_active_idx")
      .on(table.isActive)
      .where(sql`${table.isActive} = true`),
  ],
)
