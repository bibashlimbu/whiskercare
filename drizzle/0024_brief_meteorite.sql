CREATE TABLE "slot_generation_run" (
	"id" text PRIMARY KEY NOT NULL,
	"ran_at" timestamp DEFAULT now() NOT NULL,
	"success_count" integer NOT NULL,
	"failure_count" integer NOT NULL,
	"details" jsonb
);
