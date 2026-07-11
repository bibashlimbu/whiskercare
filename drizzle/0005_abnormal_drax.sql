ALTER TABLE "product_image" ADD COLUMN "variant_id" text;--> statement-breakpoint
ALTER TABLE "product_image" ADD CONSTRAINT "product_image_variant_id_product_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variant"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "productImage_variantId_idx" ON "product_image" USING btree ("variant_id");