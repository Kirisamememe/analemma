import { saveArticle } from "@/features/articles/editing/queries/save-article.query";
import { toArticleDetail } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 下書きの記事を作る procedure。 */
export const createArticle = adminProcedures.articles.create.handler(
  async ({ context, input }) => {
    const row = await context.db.transaction((tx) =>
      saveArticle(tx, {
        id: undefined,
        slug: input.slug,
        title: input.title,
        datetime: input.datetime === null ? null : new Date(input.datetime),
        coverImageId: input.coverImageId,
        summary: input.summary,
        body: input.body,
        now: context.clock.now(),
      }),
    );

    context.logger.write({
      level: "info",
      message: "記事を作った",
      details: { articleId: row.id },
    });

    return toArticleDetail(row, []);
  },
);
