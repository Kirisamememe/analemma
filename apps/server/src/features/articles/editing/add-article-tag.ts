import { changeArticleTag } from "@/features/articles/editing/queries/article-tag-assignment.query";
import { adminProcedures } from "@/procedures";

/** 記事にタグを付ける procedure。 */
export const addArticleTag = adminProcedures.articles.addTag.handler(
  async ({ context, errors, input }) => {
    const found = await context.db.transaction((tx) =>
      changeArticleTag(tx, { ...input, change: "add" }),
    );

    if (!found) throw errors.NOT_FOUND();

    context.logger.write({
      level: "info",
      message: "記事にタグを付けた",
      details: { articleId: input.id, tagId: input.tagId },
    });
  },
);
