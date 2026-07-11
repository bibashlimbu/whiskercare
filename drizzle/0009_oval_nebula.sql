ALTER TABLE "product" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "features" text;--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "more_information" text;--> statement-breakpoint
ALTER TABLE "product_variant" DROP COLUMN "description";