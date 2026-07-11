ALTER TABLE "landing_section" ADD COLUMN "display_mode" text DEFAULT 'grid' NOT NULL;--> statement-breakpoint
ALTER TABLE "landing_section" ADD COLUMN "columns" integer DEFAULT 5 NOT NULL;