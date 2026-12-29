ALTER TYPE "public"."campaign_status" ADD VALUE 'interrupted' BEFORE 'sent';--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "preheader" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "run_id" uuid;