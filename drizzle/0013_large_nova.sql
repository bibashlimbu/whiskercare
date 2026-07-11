CREATE TABLE "hot_pick" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"position" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"label" text,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hot_pick" ADD CONSTRAINT "hot_pick_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "hot_pick_product_id_idx" ON "hot_pick" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "hot_pick_position_idx" ON "hot_pick" USING btree ("position");