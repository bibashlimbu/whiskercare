import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core"
import { user } from "./auth-schema"

export const userPreferences = pgTable("user_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  // Read by lib/email/promotional.ts for promotional email blasts.
  promotionalEmailsOptIn: boolean("promotional_emails_opt_in").notNull().default(false),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})
