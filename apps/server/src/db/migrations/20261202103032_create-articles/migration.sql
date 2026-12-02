CREATE TABLE "article" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"slug" text NOT NULL UNIQUE,
	"title" text NOT NULL,
	"date" date NOT NULL,
	"cover_image_id" uuid,
	"summary" text,
	"body" text NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "article_date_id_idx" ON "article" ("date" DESC NULLS LAST,"id" DESC NULLS LAST);