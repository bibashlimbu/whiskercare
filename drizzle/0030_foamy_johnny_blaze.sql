-- The product_image -> product_variant FK was simplified from a composite
-- (variant_id, product_id) reference to a standard single-column
-- (variant_id) reference. That change was applied via `db:push`, which also
-- removed the now-orphaned composite unique index below. This migration
-- records the index drop for journal consistency.
DROP INDEX IF EXISTS "productVariant_id_productId_idx";
