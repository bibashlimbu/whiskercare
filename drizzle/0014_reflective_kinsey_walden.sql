CREATE TABLE "landing_section" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"slug" text,
	"type" text DEFAULT 'manual' NOT NULL,
	"position" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"product_limit" integer DEFAULT 8 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "landing_section_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "landing_section_product" (
	"id" text PRIMARY KEY NOT NULL,
	"section_id" text NOT NULL,
	"product_id" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "landing_section_product_unique" UNIQUE("section_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "landing_section_rule" (
	"section_id" text PRIMARY KEY NOT NULL,
	"category_id" text,
	"min_discount_percent" integer,
	"sort_by" text DEFAULT 'discount' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "landing_section_product" ADD CONSTRAINT "landing_section_product_section_id_landing_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."landing_section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landing_section_product" ADD CONSTRAINT "landing_section_product_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landing_section_rule" ADD CONSTRAINT "landing_section_rule_section_id_landing_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."landing_section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landing_section_rule" ADD CONSTRAINT "landing_section_rule_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "landing_section_position_idx" ON "landing_section" USING btree ("position");--> statement-breakpoint
CREATE INDEX "landing_section_product_section_id_idx" ON "landing_section_product" USING btree ("section_id");