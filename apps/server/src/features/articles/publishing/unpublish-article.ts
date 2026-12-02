import { setPublished } from "@/features/articles/publishing/queries/set-published.query";
import { toArticleSummary } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 記事を非公開に戻す procedure。 */
export const unpublishArticle = adminProcedures.articles.unpublish.handler(
  async ({ context, errors, input }) => {
    const row = await setPublished(context.db, {
      id: input.id,
      published: false,
      now: context.clock.now(),
    });

    if (row === undefined) {
      throw errors.NOT_FOUND();
    }

    context.logger.write({
      level: "info",
      message: "記事を非公開に戻した",
      details: { articleId: row.id },
    });

    return toArticleSummary(row);
  },
);
