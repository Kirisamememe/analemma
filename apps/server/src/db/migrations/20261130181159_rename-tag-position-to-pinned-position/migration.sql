ALTER TABLE "tag" RENAME COLUMN "position" TO "pinned_position";--> statement-breakpoint
ALTER TABLE "tag" ALTER COLUMN "pinned_position" DROP NOT NULL;--> statement-breakpoint
UPDATE "tag" SET "pinned_position" = NULL;