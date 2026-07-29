CREATE TABLE IF NOT EXISTS "user_preferences" (
	"user_id" text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
	"promotional_emails_opt_in" boolean NOT NULL DEFAULT false,
	"updated_at" timestamp NOT NULL DEFAULT now()
);
