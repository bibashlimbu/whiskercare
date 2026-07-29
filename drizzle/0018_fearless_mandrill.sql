CREATE TABLE "nav_item" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"link_type" text DEFAULT 'category' NOT NULL,
	"category_id" text,
	"custom_url" text,
	"column_group" text,
	"badge" text,
	"parent_id" text,
	"position" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nav_item" ADD CONSTRAINT "nav_item_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nav_item" ADD CONSTRAINT "nav_item_parent_id_nav_item_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."nav_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "nav_item_parent_id_idx" ON "nav_item" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "nav_item_parent_position_idx" ON "nav_item" USING btree ("parent_id","position");