import { pgTable, text, timestamp, index } from "drizzle-orm/pg-core"

export const pendingSignup = pgTable(
  "pending_signup",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    password: text("password").notNull(),
    otp: text("otp").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("pending_signup_email_idx").on(table.email)],
)
