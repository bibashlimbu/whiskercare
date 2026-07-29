-- Add userId column (nullable for existing anonymous reviews)
ALTER TABLE review ADD COLUMN user_id text REFERENCES "user"(id) ON DELETE SET NULL;

-- Index for looking up reviews by user
CREATE INDEX review_userId_idx ON review (user_id);

-- Unique constraint: one review per user per product (only enforced when userId is set)
CREATE UNIQUE INDEX review_userId_productId_idx ON review (user_id, product_id) WHERE user_id IS NOT NULL;
