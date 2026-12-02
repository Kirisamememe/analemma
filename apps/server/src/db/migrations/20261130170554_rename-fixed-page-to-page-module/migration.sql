ALTER TABLE "fixed_page" RENAME TO "page_module";--> statement-breakpoint
ALTER INDEX "fixed_page_kind_idx" RENAME TO "page_module_kind_idx";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_pkey" TO "page_module_pkey";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_slug_key" TO "page_module_slug_key";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_kind_kind_name_fkey" TO "page_module_kind_kind_name_fkey";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_id_not_null" TO "page_module_id_not_null";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_kind_not_null" TO "page_module_kind_not_null";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_slug_not_null" TO "page_module_slug_not_null";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_title_not_null" TO "page_module_title_not_null";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_content_not_null" TO "page_module_content_not_null";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_created_at_not_null" TO "page_module_created_at_not_null";--> statement-breakpoint
ALTER TABLE "page_module" RENAME CONSTRAINT "fixed_page_updated_at_not_null" TO "page_module_updated_at_not_null";