import { changeArticleTag } from "@/features/articles/editing/queries/article-tag-assignment.query";
import { adminProcedures } from "@/procedures";

/** 記事からタグを外す procedure。 */
export const removeArticleTag = adminProcedures.articles.removeTag.handler(
  async ({ context, errors, input }) => {
    const found = await context.db.transaction((tx) =>
      changeArticleTag(tx, { ...input, change: "remove" }),
    );

    if (!found) throw errors.NOT_FOUND();

    context.logger.write({
      level: "info",
      message: "記事からタグを外した",
      details: { articleId: input.id, tagId: input.tagId },
    });
  },
);
