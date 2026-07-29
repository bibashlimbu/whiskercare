CREATE TABLE IF NOT EXISTS "pending_signup" (
  "id" text PRIMARY KEY,
  "email" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "password" text NOT NULL,
  "otp" text NOT NULL,
  "expires_at" timestamp NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "pending_signup_email_idx" ON "pending_signup" ("email");
