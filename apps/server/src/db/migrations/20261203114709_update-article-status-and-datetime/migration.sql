CREATE TYPE "article_status" AS ENUM('draft', 'published', 'unpublished');--> statement-breakpoint
ALTER TABLE "article" RENAME COLUMN "date" TO "datetime";--> statement-breakpoint
ALTER TABLE "article" RENAME CONSTRAINT "article_date_not_null" TO "article_datetime_not_null";--> statement-breakpoint
ALTER INDEX "article_date_id_idx" RENAME TO "article_datetime_id_idx";--> statement-breakpoint
ALTER TABLE "article" ALTER COLUMN "datetime" SET DATA TYPE timestamp with time zone USING ("datetime"::timestamp AT TIME ZONE 'UTC');--> statement-breakpoint
ALTER TABLE "article" ADD COLUMN "status" "article_status";--> statement-breakpoint
UPDATE "article" SET "status" = CASE WHEN "published_at" IS NULL THEN 'draft'::"article_status" ELSE 'published'::"article_status" END;--> statement-breakpoint
ALTER TABLE "article" ALTER COLUMN "status" SET NOT NULL;