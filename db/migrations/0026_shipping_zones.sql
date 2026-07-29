-- Migration 0026: Shipping zones + settings + order.shipping_cost

-- 1. Shipping zones table
CREATE TABLE IF NOT EXISTS "shipping_zone" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "districts" text[] NOT NULL DEFAULT '{}',
  "rate" numeric(10,2) NOT NULL,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

-- 2. Shipping settings singleton table
CREATE TABLE IF NOT EXISTS "shipping_settings" (
  "id" text PRIMARY KEY,
  "default_rate" numeric(10,2) NOT NULL,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

-- Singleton enforcement: only one active settings row
CREATE UNIQUE INDEX IF NOT EXISTS "shipping_settings_single_active_idx"
  ON "shipping_settings" ("is_active")
  WHERE "is_active" = true;

-- 3. Add shipping_cost to order table (backfills existing rows with 0)
ALTER TABLE "order"
  ADD COLUMN IF NOT EXISTS "shipping_cost" numeric(10,2) NOT NULL DEFAULT 0;

-- 4. GIN index for district array lookups on shipping zones
CREATE INDEX IF NOT EXISTS "shipping_zone_districts_idx"
  ON "shipping_zone" USING GIN ("districts");

-- 5. Seed default settings row (₹100 placeholder — admin should configure)
INSERT INTO "shipping_settings" ("id", "default_rate", "is_active", "created_at", "updated_at")
VALUES ('default', 100, true, now(), now())
ON CONFLICT ("id") DO NOTHING;
