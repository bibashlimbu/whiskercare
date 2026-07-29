ALTER TABLE "cart" DROP CONSTRAINT "cart_user_id_unique";--> statement-breakpoint
DROP INDEX "cart_userId_idx";--> statement-breakpoint
ALTER TABLE "cart" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "cart" ADD COLUMN "guest_session_id" text;--> statement-breakpoint
CREATE INDEX "cart_guestSessionId_idx" ON "cart" USING btree ("guest_session_id");--> statement-breakpoint
CREATE UNIQUE INDEX "cart_userId_not_null_idx" ON "cart" USING btree ("user_id") WHERE "cart"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "cart_userId_idx" ON "cart" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "cart" ADD CONSTRAINT "cart_identity_check" CHECK (("cart"."user_id" IS NOT NULL) <> ("cart"."guest_session_id" IS NOT NULL));