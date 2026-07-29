CREATE TABLE "availability_override" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"date" text NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"slot_duration_minutes" integer DEFAULT 30 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "availability_template" ADD COLUMN "valid_from" text;--> statement-breakpoint
ALTER TABLE "availability_template" ADD COLUMN "valid_until" text;--> statement-breakpoint
ALTER TABLE "availability_override" ADD CONSTRAINT "availability_override_provider_id_provider_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."provider"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "availability_override_providerId_idx" ON "availability_override" USING btree ("provider_id");--> statement-breakpoint
CREATE INDEX "availability_override_provider_date_idx" ON "availability_override" USING btree ("provider_id","date");