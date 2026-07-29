-- Drop old unique constraint that only allowed one entry per product
DROP INDEX IF EXISTS "wishlistItem_userId_productId_idx";

-- For NULL variant_id (wishlisted from product card): one entry per (user_id, product_id)
CREATE UNIQUE INDEX "wishlistItem_userId_productId_noVariant_idx"
  ON wishlist_item (user_id, product_id)
  WHERE variant_id IS NULL;

-- For non-NULL variant_id (wishlisted from PDP): one entry per (user_id, product_id, variant_id)
CREATE UNIQUE INDEX "wishlistItem_userId_productId_variantId_idx"
  ON wishlist_item (user_id, product_id, variant_id)
  WHERE variant_id IS NOT NULL;
