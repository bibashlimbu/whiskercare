CREATE TABLE "availability_template" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"day_of_week" integer NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"slot_duration_minutes" integer DEFAULT 30 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"bio" text,
	"photo_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider_service" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"service_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "provider_service_unique" UNIQUE("provider_id","service_id")
);
--> statement-breakpoint
CREATE TABLE "service" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"duration_minutes" integer NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"delivery_mode" text DEFAULT 'in_person' NOT NULL,
	"payment_mode" text DEFAULT 'pay_later' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "availability_template" ADD CONSTRAINT "availability_template_provider_id_provider_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."provider"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_service" ADD CONSTRAINT "provider_service_provider_id_provider_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."provider"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_service" ADD CONSTRAINT "provider_service_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "availability_template_providerId_idx" ON "availability_template" USING btree ("provider_id");--> statement-breakpoint
CREATE INDEX "availability_template_provider_day_idx" ON "availability_template" USING btree ("provider_id","day_of_week");--> statement-breakpoint
CREATE INDEX "provider_isActive_idx" ON "provider" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "provider_name_idx" ON "provider" USING btree ("name");--> statement-breakpoint
CREATE INDEX "provider_service_providerId_idx" ON "provider_service" USING btree ("provider_id");--> statement-breakpoint
CREATE INDEX "provider_service_serviceId_idx" ON "provider_service" USING btree ("service_id");--> statement-breakpoint
CREATE INDEX "service_isActive_idx" ON "service" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "service_name_idx" ON "service" USING btree ("name");