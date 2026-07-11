DROP INDEX "productImage_isPrimary_idx";--> statement-breakpoint
ALTER TABLE "brand" ADD COLUMN "show_on_home" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "category" ADD COLUMN "show_on_home" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Cleanup: keep only the first primary image per product, demote duplicates to non-primary
UPDATE "product_image"
SET "is_primary" = false
WHERE "id" IN (
  SELECT "id"
  FROM (
    SELECT "id", ROW_NUMBER() OVER (PARTITION BY "product_id" ORDER BY "sort_order", "created_at") AS "rn"
    FROM "product_image"
    WHERE "is_primary" = true
  ) ranked
  WHERE "rn" > 1
);--> statement-breakpoint
CREATE UNIQUE INDEX "productImage_productId_isPrimary_idx" ON "product_image" USING btree ("product_id") WHERE "product_image"."is_primary" = true;--> statement-breakpoint
-- Cleanup: fix any categories where id equals parent_id
UPDATE "category"
SET "parent_id" = NULL
WHERE "id" = "parent_id";--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_self_parent_check" CHECK ("category"."parent_id" IS NULL OR "category"."id" <> "category"."parent_id");