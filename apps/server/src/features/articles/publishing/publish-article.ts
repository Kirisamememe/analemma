import { setPublished } from "@/features/articles/publishing/queries/set-published.query";
import { toArticleSummary } from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

/** 記事を公開する procedure。 */
export const publishArticle = adminProcedures.articles.publish.handler(
  async ({ context, errors, input }) => {
    const row = await setPublished(context.db, {
      id: input.id,
      published: true,
      now: context.clock.now(),
    });

    if (row === undefined) {
      throw errors.NOT_FOUND();
    }

    context.logger.write({
      level: "info",
      message: "記事を公開した",
      details: { articleId: row.id },
    });

    return toArticleSummary(row);
  },
);
