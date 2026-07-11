ALTER TABLE "product" DROP CONSTRAINT "product_sku_unique";--> statement-breakpoint
ALTER TABLE "product_variant" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "product_variant" ADD COLUMN "short_description" text;--> statement-breakpoint
ALTER TABLE "product_variant" ADD COLUMN "weight" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "product" DROP COLUMN "description";--> statement-breakpoint
ALTER TABLE "product" DROP COLUMN "short_description";--> statement-breakpoint
ALTER TABLE "product" DROP COLUMN "base_price";--> statement-breakpoint
ALTER TABLE "product" DROP COLUMN "sale_price";--> statement-breakpoint
ALTER TABLE "product" DROP COLUMN "sku";--> statement-breakpoint
ALTER TABLE "product" DROP COLUMN "weight";--> statement-breakpoint
ALTER TABLE "product" DROP COLUMN "stock_quantity";