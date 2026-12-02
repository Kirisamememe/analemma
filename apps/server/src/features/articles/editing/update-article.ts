import {
  lockArticle,
  saveArticle,
} from "@/features/articles/editing/queries/save-article.query";
import { readArticleRelations } from "@/features/articles/queries/read-article-relations.query";
import { toArticleDetail } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

type MissingArticle = {
  /** どの結果か。 */
  readonly _tag: "Missing";
};

const MISSING: MissingArticle = { _tag: "Missing" };

/** 記事の内容を書き換える procedure。 */
export const updateArticle = adminProcedures.articles.update.handler(
  async ({ context, errors, input }) => {
    const result = await context.db.transaction(async (tx) => {
      const existing = await lockArticle(tx, input.id);

      if (existing === undefined) {
        return MISSING;
      }

      const tagsByArticle = await readArticleRelations(tx, [existing.id]);

      const saved = await saveArticle(tx, {
        id: existing.id,
        slug: input.slug,
        title: input.title,
        date: input.date,
        coverImageId: input.coverImageId,
        summary: input.summary,
        body: input.body,
        now: context.clock.now(),
      });

      return saved._tag === "Saved"
        ? { ...saved, tags: tagsByArticle.get(existing.id) ?? [] }
        : saved;
    });

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "SlugTaken":
        throw errors.SLUG_TAKEN();
      case "Saved":
        context.logger.write({
          level: "info",
          message: "記事を書き換えた",
          details: { articleId: result.row.id },
        });

        return toArticleDetail(result.row, result.tags);
    }
  },
);
