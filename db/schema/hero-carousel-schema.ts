import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  integer,
  pgTable,
  uniqueIndex,
  text,
  check,
  timestamp,
} from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const heroCarousel = pgTable(
  "hero_carousel",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    autoplay: boolean("autoplay").default(true).notNull(),
    loop: boolean("loop").default(true).notNull(),
    showArrows: boolean("show_arrows").default(true).notNull(),
    showDots: boolean("show_dots").default(true).notNull(),
    intervalMs: integer("interval_ms").default(5000).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("hero_carousel_single_active_idx").on(table.isActive).where(sql`${table.isActive} = true`),
  ],
)

export const heroCarouselSlide = pgTable(
  "hero_carousel_slide",
  {
    id: text("id").primaryKey(),
    carouselId: text("carousel_id")
      .notNull()
      .references(() => heroCarousel.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    eyebrow: text("eyebrow").notNull(),
    ctaLabel: text("cta_label").notNull(),
    href: text("href").notNull(),
    desktopImage: text("desktop_image").notNull(),
    mobileImage: text("mobile_image").notNull(),
    status: text("status").default("draft").notNull(),
    publishAt: timestamp("publish_at"),
    sortOrder: integer("sort_order").notNull(),
    isVisible: boolean("is_visible").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("hero_carousel_slide_carouselId_idx").on(table.carouselId),
    index("hero_carousel_slide_sortOrder_idx").on(table.sortOrder),
    check(
      "hero_carousel_slide_status_check",
      sql`${table.status} in ('published', 'draft', 'scheduled')`,
    ),
  ],
)

export const heroCarouselRelations = relations(heroCarousel, ({ many }) => ({
  slides: many(heroCarouselSlide),
}))

export const heroCarouselSlideRelations = relations(heroCarouselSlide, ({ one }) => ({
  carousel: one(heroCarousel, {
    fields: [heroCarouselSlide.carouselId],
    references: [heroCarousel.id],
  }),
}))
