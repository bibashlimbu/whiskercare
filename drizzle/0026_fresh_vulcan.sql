ALTER TABLE "booking" ADD COLUMN IF NOT EXISTS "payment_mode_choice" text;--> statement-breakpoint
UPDATE "booking" b
SET "payment_mode_choice" = COALESCE(
  (
    SELECT
      CASE s."payment_mode"
        WHEN 'upfront' THEN 'upfront'
        WHEN 'pay_later' THEN 'pay_later'
        ELSE CASE WHEN b."status" = 'pending_payment' THEN 'upfront' ELSE 'pay_later' END
      END
    FROM "service" s
    WHERE s."id" = b."service_id"
  ),
  CASE WHEN b."status" = 'pending_payment' THEN 'upfront' ELSE 'pay_later' END
);
