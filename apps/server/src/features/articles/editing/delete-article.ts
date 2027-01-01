import { deleteArticle as deleteArticleRow } from "@/features/articles/editing/queries/delete-article.query";
import { adminProcedures } from "@/procedures";

/** 記事を削除する procedure。 */
export const deleteArticle = adminProcedures.articles.delete.handler(
  async ({ context, errors, input }) => {
    if (!(await deleteArticleRow(context.db, input.id))) {
      throw errors.NOT_FOUND();
    }

    context.logger.write({
      level: "info",
      message: "記事を削除した",
      details: { articleId: input.id },
    });
  },
);
