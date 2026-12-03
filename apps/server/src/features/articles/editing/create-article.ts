import { saveArticle } from "@/features/articles/editing/queries/save-article.query";
import { toArticleDetail } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 下書きの記事を作る procedure。 */
export const createArticle = adminProcedures.articles.create.handler(
  async ({ context, errors, input }) => {
    const result = await context.db.transaction((tx) =>
      saveArticle(tx, {
        id: undefined,
        slug: input.slug,
        title: input.title,
        datetime: new Date(input.datetime),
        coverImageId: input.coverImageId,
        summary: input.summary,
        body: input.body,
        now: context.clock.now(),
      }),
    );

    if (result._tag === "SlugTaken") {
      throw errors.SLUG_TAKEN();
    }

    context.logger.write({
      level: "info",
      message: "記事を作った",
      details: { articleId: result.row.id },
    });

    return toArticleDetail(result.row, []);
  },
);
