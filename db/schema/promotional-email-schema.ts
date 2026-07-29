import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core"
import { user } from "./auth-schema"

export const promotionalEmailLog = pgTable("promotional_email_log", {
  id: text("id").primaryKey(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  sentByUserId: text("sent_by_user_id").references(() => user.id, { onDelete: "set null" }),
  totalRecipients: integer("total_recipients").notNull(),
  successCount: integer("success_count").notNull(),
  failureCount: integer("failure_count").notNull(),
  sentAt: timestamp("sent_at").defaultNow().notNull(),
})
