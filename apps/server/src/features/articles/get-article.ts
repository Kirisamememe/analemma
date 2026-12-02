import { findArticle } from "@/features/articles/queries/articles.query";
import { toArticleDetail } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 本文を含む記事を ID で返す procedure。 */
export const getArticle = adminProcedures.articles.get.handler(
  async ({ context, errors, input }) => {
    const row = await findArticle(context.db, input.id);

    if (row === undefined) {
      throw errors.NOT_FOUND();
    }

    return toArticleDetail(row, row.tags);
  },
);
