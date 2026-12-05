import {
  type ListingProblem,
  findListingProblem,
} from "@/features/articles/editing/listing-problems";
import {
  lockArticle,
  saveArticle,
} from "@/features/articles/editing/queries/save-article.query";
import { readArticleTags } from "@/features/articles/queries/articles.query";
import {
  type ArticleDetail,
  toArticleDetail,
} from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

type MissingArticle = {
  /** どの結果か。 */
  readonly _tag: "Missing";
};

type SavedArticle = {
  /** どの結果か。 */
  readonly _tag: "Saved";
  /** 書き換えた記事。 */
  readonly article: ArticleDetail;
};

const MISSING: MissingArticle = { _tag: "Missing" };

/** 記事の内容を書き換える procedure。 */
export const updateArticle = adminProcedures.articles.update.handler(
  async ({ context, errors, input }) => {
    const datetime = input.datetime === null ? null : new Date(input.datetime);

    const result = await context.db.transaction(
      async (tx): Promise<MissingArticle | ListingProblem | SavedArticle> => {
        const existing = await lockArticle(tx, input.id);

        if (existing === undefined) {
          return MISSING;
        }

        const problem =
          existing.status === "draft"
            ? undefined
            : await findListingProblem(tx, { ...input, datetime });

        if (problem !== undefined) {
          return problem;
        }

        const tags = await readArticleTags(tx, existing.id);

        const row = await saveArticle(tx, {
          id: existing.id,
          slug: input.slug,
          title: input.title,
          datetime,
          coverImageId: input.coverImageId,
          summary: input.summary,
          body: input.body,
          now: context.clock.now(),
        });

        return { _tag: "Saved", article: toArticleDetail(row, tags) };
      },
    );

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "Incomplete":
        throw errors.INCOMPLETE_ARTICLE({ data: { fields: result.fields } });
      case "SlugTaken":
        throw errors.SLUG_TAKEN();
      case "Saved":
        context.logger.write({
          level: "info",
          message: "記事を書き換えた",
          details: { articleId: result.article.id },
        });

        return result.article;
    }
  },
);
