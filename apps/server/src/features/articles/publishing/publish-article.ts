import { lockArticle } from "@/features/articles/editing/queries/save-article.query";
import { setPublished } from "@/features/articles/publishing/queries/set-published.query";
import { readArticleRelations } from "@/features/articles/queries/read-article-relations.query";
import { toArticleSummary } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 記事を公開する procedure。 */
export const publishArticle = adminProcedures.articles.publish.handler(
  async ({ context, errors, input }) => {
    const updated = await context.db.transaction(async (tx) => {
      const existing = await lockArticle(tx, input.id);

      if (existing === undefined) return undefined;

      const tagsByArticle = await readArticleRelations(tx, [existing.id]);

      const row = await setPublished(tx, {
        id: existing.id,
        published: true,
        now: context.clock.now(),
      });

      return row === undefined
        ? undefined
        : toArticleSummary(row, tagsByArticle.get(existing.id) ?? []);
    });

    if (updated === undefined) {
      throw errors.NOT_FOUND();
    }

    context.logger.write({
      level: "info",
      message: "記事を公開した",
      details: { articleId: updated.id },
    });

    return updated;
  },
);
