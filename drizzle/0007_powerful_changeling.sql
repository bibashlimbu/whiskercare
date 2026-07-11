ALTER TABLE "product_image" DROP CONSTRAINT "product_image_variant_id_product_variant_id_fk";
--> statement-breakpoint
ALTER TABLE "order_item" DROP CONSTRAINT "order_item_product_id_product_id_fk";
--> statement-breakpoint
ALTER TABLE "product_image" ADD CONSTRAINT "product_image_variant_id_product_id_product_variant_id_product_id_fk" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variant"("id","product_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cartItem_cartId_productId_variantId_idx" ON "cart_item" USING btree ("cart_id","product_id","variant_id");