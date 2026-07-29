ALTER TABLE "booking" ADD COLUMN "manage_token" text;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "confirmation_code" text;--> statement-breakpoint
UPDATE "booking" SET "manage_token" = md5(random()::text || "id"::text) WHERE "manage_token" IS NULL;--> statement-breakpoint
UPDATE "booking" SET "confirmation_code" = upper(substring(replace(md5(random()::text || "id"::text), '-', '') from 1 for 6)) WHERE "confirmation_code" IS NULL;--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "manage_token" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "confirmation_code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_manage_token_unique" UNIQUE("manage_token");--> statement-breakpoint
CREATE INDEX "booking_confirmationCode_idx" ON "booking" USING btree ("confirmation_code");
