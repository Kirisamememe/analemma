ALTER TABLE "image_tag" RENAME TO "tag";--> statement-breakpoint
ALTER TABLE "tag" RENAME CONSTRAINT "image_tag_pkey" TO "tag_pkey";--> statement-breakpoint
ALTER TABLE "tag" RENAME CONSTRAINT "image_tag_name_key" TO "tag_name_key";--> statement-breakpoint
ALTER TABLE "tag" RENAME CONSTRAINT "image_tag_id_not_null" TO "tag_id_not_null";--> statement-breakpoint
ALTER TABLE "tag" RENAME CONSTRAINT "image_tag_name_not_null" TO "tag_name_not_null";--> statement-breakpoint
ALTER TABLE "tag" RENAME CONSTRAINT "image_tag_position_not_null" TO "tag_position_not_null";--> statement-breakpoint
ALTER TABLE "image_tag_assignment" RENAME CONSTRAINT "image_tag_assignment_tag_id_image_tag_id_fkey" TO "image_tag_assignment_tag_id_tag_id_fkey";