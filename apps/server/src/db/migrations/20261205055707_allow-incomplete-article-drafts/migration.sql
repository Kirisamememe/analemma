ALTER TABLE "article" DROP CONSTRAINT "article_slug_key";--> statement-breakpoint
ALTER TABLE "article" ALTER COLUMN "slug" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "article" ALTER COLUMN "title" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "article" ALTER COLUMN "datetime" DROP NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "article_slug_not_draft_idx" ON "article" ("slug") WHERE "status" <> 'draft';--> statement-breakpoint
ALTER TABLE "article" ADD CONSTRAINT "article_draft_fields_check" CHECK ("status" = 'draft' or ("slug" is not null and "title" is not null and "datetime" is not null));