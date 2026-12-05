import { changeListing } from "@/features/articles/publishing/change-listing";
import { adminProcedures } from "@/procedures";

/** 記事を非公開に戻す procedure。 */
export const unpublishArticle = adminProcedures.articles.unpublish.handler(
  async ({ context, errors, input }) => {
    const result = await context.db.transaction((tx) =>
      changeListing(tx, {
        id: input.id,
        published: false,
        now: context.clock.now(),
      }),
    );

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "Incomplete":
        throw errors.INCOMPLETE_ARTICLE({ data: { fields: result.fields } });
      case "SlugTaken":
        throw errors.SLUG_TAKEN();
      case "Changed":
        context.logger.write({
          level: "info",
          message: "記事を非公開に戻した",
          details: { articleId: result.article.id },
        });

        return result.article;
    }
  },
);
