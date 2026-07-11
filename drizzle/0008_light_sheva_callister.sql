ALTER TABLE "product_image" DROP CONSTRAINT "product_image_variant_id_product_id_product_variant_id_product_id_fk";
--> statement-breakpoint
ALTER TABLE "product_image" ADD CONSTRAINT "product_image_variant_id_product_id_product_variant_id_product_id_fk" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variant"("id","product_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "productVariant_id_productId_idx" ON "product_variant" USING btree ("id","product_id");