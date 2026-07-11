CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS product_name_trgm_idx ON "product" USING GIN ("name" gin_trgm_ops);
