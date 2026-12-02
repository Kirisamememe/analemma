import { findArticle } from "@/features/articles/queries/articles.query";
import { readArticleRelations } from "@/features/articles/queries/read-article-relations.query";
import { toArticleDetail } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 本文を含む記事を ID で返す procedure。 */
export const getArticle = adminProcedures.articles.get.handler(
  async ({ context, errors, input }) => {
    const article = await context.db.transaction(
      async (tx) => {
        const row = await findArticle(tx, input.id);

        if (row === undefined) return undefined;

        const tagsByArticle = await readArticleRelations(tx, [row.id]);

        return toArticleDetail(row, tagsByArticle.get(row.id) ?? []);
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );

    if (article === undefined) {
      throw errors.NOT_FOUND();
    }

    return article;
  },
);
