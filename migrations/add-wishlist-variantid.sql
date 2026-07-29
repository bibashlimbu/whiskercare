ALTER TABLE wishlist_item ADD COLUMN variant_id text REFERENCES product_variant(id) ON DELETE SET NULL;
