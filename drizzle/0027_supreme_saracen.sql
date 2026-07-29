CREATE TABLE "rate_limit_entry" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"reset_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE INDEX "rate_limit_entry_resetAt_idx" ON "rate_limit_entry" USING btree ("reset_at");