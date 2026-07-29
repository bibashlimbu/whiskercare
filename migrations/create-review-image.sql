CREATE TABLE IF NOT EXISTS "review_image" (
  "id" text PRIMARY KEY,
  "review_id" text NOT NULL REFERENCES "review"("id") ON DELETE CASCADE,
  "image_url" text NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "reviewImage_reviewId_idx" ON "review_image" ("review_id");
