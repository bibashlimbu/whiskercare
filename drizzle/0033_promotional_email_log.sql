CREATE TABLE IF NOT EXISTS "promotional_email_log" (
	"id" text PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"sent_by_user_id" text REFERENCES "user"(id) ON DELETE SET NULL,
	"total_recipients" integer NOT NULL,
	"success_count" integer NOT NULL,
	"failure_count" integer NOT NULL,
	"sent_at" timestamp DEFAULT now() NOT NULL
);
