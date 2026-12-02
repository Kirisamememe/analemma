CREATE TABLE "article_tag_assignment" (
	"article_id" uuid,
	"tag_id" uuid,
	CONSTRAINT "article_tag_assignment_pkey" PRIMARY KEY("article_id","tag_id")
);
--> statement-breakpoint
CREATE INDEX "article_tag_assignment_tag_article_idx" ON "article_tag_assignment" ("tag_id","article_id");--> statement-breakpoint
ALTER TABLE "article_tag_assignment" ADD CONSTRAINT "article_tag_assignment_article_id_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "article"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "article_tag_assignment" ADD CONSTRAINT "article_tag_assignment_tag_id_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tag"("id") ON DELETE RESTRICT;