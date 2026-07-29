import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core"
import { user } from "./auth-schema"

export const service = pgTable(
  "service",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    durationMinutes: integer("duration_minutes").notNull(),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    deliveryMode: text("delivery_mode")
      .$type<"in_person" | "video" | "phone">()
      .notNull()
      .default("in_person"),
    paymentMode: text("payment_mode")
      .$type<"upfront" | "pay_later" | "both">()
      .notNull()
      .default("pay_later"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("service_isActive_idx").on(table.isActive),
    index("service_name_idx").on(table.name),
  ],
)

export const provider = pgTable(
  "provider",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    bio: text("bio"),
    photoUrl: text("photo_url"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("provider_isActive_idx").on(table.isActive),
    index("provider_name_idx").on(table.name),
  ],
)

export const providerService = pgTable(
  "provider_service",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => provider.id, { onDelete: "cascade" }),
    serviceId: text("service_id")
      .notNull()
      .references(() => service.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("provider_service_unique").on(
      table.providerId,
      table.serviceId,
    ),
    index("provider_service_providerId_idx").on(table.providerId),
    index("provider_service_serviceId_idx").on(table.serviceId),
  ],
)

export const availabilityTemplate = pgTable(
  "availability_template",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => provider.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    slotDurationMinutes: integer("slot_duration_minutes")
      .notNull()
      .default(30),
    validFrom: text("valid_from"),
    validUntil: text("valid_until"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("availability_template_providerId_idx").on(table.providerId),
    index("availability_template_provider_day_idx").on(
      table.providerId,
      table.dayOfWeek,
    ),
  ],
)

export const bookingSlot = pgTable(
  "booking_slot",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => provider.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at").notNull(),
    endsAt: timestamp("ends_at").notNull(),
    isBlocked: boolean("is_blocked").notNull().default(false),
    isBooked: boolean("is_booked").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("booking_slot_provider_starts_unique").on(
      table.providerId,
      table.startsAt,
    ),
    index("booking_slot_provider_starts_idx").on(
      table.providerId,
      table.startsAt,
    ),
    index("booking_slot_provider_blocked_idx").on(
      table.providerId,
      table.isBlocked,
    ),
  ],
)

export const providerBlackout = pgTable(
  "provider_blackout",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => provider.id, { onDelete: "cascade" }),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("provider_blackout_providerId_idx").on(table.providerId),
    index("provider_blackout_dates_idx").on(
      table.providerId,
      table.startDate,
      table.endDate,
    ),
  ],
)

export const availabilityOverride = pgTable(
  "availability_override",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => provider.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    slotDurationMinutes: integer("slot_duration_minutes")
      .notNull()
      .default(30),
    isActive: boolean("is_active").notNull().default(true),
    note: text("note"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("availability_override_providerId_idx").on(table.providerId),
    index("availability_override_provider_date_idx").on(
      table.providerId,
      table.date,
    ),
  ],
)

export const booking = pgTable(
  "booking",
  {
    id: text("id").primaryKey(),
    slotId: text("slot_id")
      .notNull()
      .references(() => bookingSlot.id, { onDelete: "restrict" }),
    serviceId: text("service_id")
      .notNull()
      .references(() => service.id, { onDelete: "restrict" }),
    providerId: text("provider_id")
      .notNull()
      .references(() => provider.id, { onDelete: "restrict" }),
    userId: text("user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    guestPhone: text("guest_phone"),
    petName: text("pet_name").notNull(),
    notes: text("notes"),
    paymentModeChoice: text("payment_mode_choice").$type<
      "upfront" | "pay_later"
    >(),
    manageToken: text("manage_token").notNull().unique(),
    confirmationCode: text("confirmation_code").notNull(),
    status: text("status")
      .$type<"pending_payment" | "confirmed" | "cancelled" | "completed">()
      .notNull()
      .default("confirmed"),
    transactionRef: text("transaction_ref"),
    refundStatus: text("refund_status")
      .$type<"not_applicable" | "pending_manual" | "processed" | "failed">()
      .notNull()
      .default("not_applicable"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    reminderSentAt: timestamp("reminder_sent_at"),
  },
  (table) => [
    index("booking_slotId_idx").on(table.slotId),
    index("booking_providerId_idx").on(table.providerId),
    index("booking_status_idx").on(table.status),
    index("booking_userId_idx").on(table.userId),
    index("booking_confirmationCode_idx").on(table.confirmationCode),
    index("booking_reminderSentAt_idx").on(table.reminderSentAt),
  ],
)

export const paymentTransaction = pgTable(
  "payment_transaction",
  {
    id: text("id").primaryKey(),
    gateway: text("gateway").$type<"esewa">().notNull(),
    transactionRef: text("transaction_ref").notNull(),
    bookingId: text("booking_id").references(() => booking.id, {
      onDelete: "cascade",
    }),
    status: text("status")
      .$type<"initiated" | "success" | "failed" | "cancelled">()
      .notNull()
      .default("initiated"),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("NPR"),
    gatewayMetadata: jsonb("gateway_metadata"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("payment_transaction_ref_unique").on(table.transactionRef),
    index("payment_transaction_bookingId_idx").on(table.bookingId),
  ],
)

export const slotGenerationRun = pgTable("slot_generation_run", {
  id: text("id").primaryKey(),
  ranAt: timestamp("ran_at").defaultNow().notNull(),
  successCount: integer("success_count").notNull(),
  failureCount: integer("failure_count").notNull(),
  details: jsonb("details"),
})

export const reminderEmailRun = pgTable("reminder_email_run", {
  id: text("id").primaryKey(),
  ranAt: timestamp("ran_at").defaultNow().notNull(),
  successCount: integer("success_count").notNull(),
  failureCount: integer("failure_count").notNull(),
  details: jsonb("details"),
})

export const rateLimitEntry = pgTable(
  "rate_limit_entry",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    resetAt: timestamp("reset_at").notNull(),
  },
  (table) => [index("rate_limit_entry_resetAt_idx").on(table.resetAt)],
)

// --- Relations ---

export const serviceRelations = relations(service, ({ many }) => ({
  providerServices: many(providerService),
}))

export const providerRelations = relations(provider, ({ many }) => ({
  providerServices: many(providerService),
  availabilityTemplates: many(availabilityTemplate),
  availabilityOverrides: many(availabilityOverride),
  bookingSlots: many(bookingSlot),
  blackouts: many(providerBlackout),
}))

export const providerServiceRelations = relations(
  providerService,
  ({ one }) => ({
    provider: one(provider, {
      fields: [providerService.providerId],
      references: [provider.id],
    }),
    service: one(service, {
      fields: [providerService.serviceId],
      references: [service.id],
    }),
  }),
)

export const availabilityTemplateRelations = relations(
  availabilityTemplate,
  ({ one }) => ({
    provider: one(provider, {
      fields: [availabilityTemplate.providerId],
      references: [provider.id],
    }),
  }),
)

export const bookingSlotRelations = relations(bookingSlot, ({ one }) => ({
  provider: one(provider, {
    fields: [bookingSlot.providerId],
    references: [provider.id],
  }),
}))

export const providerBlackoutRelations = relations(
  providerBlackout,
  ({ one }) => ({
    provider: one(provider, {
      fields: [providerBlackout.providerId],
      references: [provider.id],
    }),
  }),
)

export const availabilityOverrideRelations = relations(
  availabilityOverride,
  ({ one }) => ({
    provider: one(provider, {
      fields: [availabilityOverride.providerId],
      references: [provider.id],
    }),
  }),
)

export const bookingRelations = relations(booking, ({ one, many }) => ({
  slot: one(bookingSlot, {
    fields: [booking.slotId],
    references: [bookingSlot.id],
  }),
  service: one(service, {
    fields: [booking.serviceId],
    references: [service.id],
  }),
  provider: one(provider, {
    fields: [booking.providerId],
    references: [provider.id],
  }),
  transactions: many(paymentTransaction),
}))

export const paymentTransactionRelations = relations(
  paymentTransaction,
  ({ one }) => ({
    booking: one(booking, {
      fields: [paymentTransaction.bookingId],
      references: [booking.id],
    }),
  }),
)
