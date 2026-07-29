CREATE TABLE "booking_slot" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"starts_at" timestamp NOT NULL,
	"ends_at" timestamp NOT NULL,
	"is_blocked" boolean DEFAULT false NOT NULL,
	"is_booked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "booking_slot_provider_starts_unique" UNIQUE("provider_id","starts_at")
);
--> statement-breakpoint
CREATE TABLE "provider_blackout" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "booking_slot" ADD CONSTRAINT "booking_slot_provider_id_provider_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."provider"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_blackout" ADD CONSTRAINT "provider_blackout_provider_id_provider_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."provider"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_slot_provider_starts_idx" ON "booking_slot" USING btree ("provider_id","starts_at");--> statement-breakpoint
CREATE INDEX "booking_slot_provider_blocked_idx" ON "booking_slot" USING btree ("provider_id","is_blocked");--> statement-breakpoint
CREATE INDEX "provider_blackout_providerId_idx" ON "provider_blackout" USING btree ("provider_id");--> statement-breakpoint
CREATE INDEX "provider_blackout_dates_idx" ON "provider_blackout" USING btree ("provider_id","start_date","end_date");