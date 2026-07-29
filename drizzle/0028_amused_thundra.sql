CREATE TABLE "reminder_email_run" (
	"id" text PRIMARY KEY NOT NULL,
	"ran_at" timestamp DEFAULT now() NOT NULL,
	"success_count" integer NOT NULL,
	"failure_count" integer NOT NULL,
	"details" jsonb
);
--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "reminder_sent_at" timestamp;--> statement-breakpoint
CREATE INDEX "booking_reminderSentAt_idx" ON "booking" USING btree ("reminder_sent_at");