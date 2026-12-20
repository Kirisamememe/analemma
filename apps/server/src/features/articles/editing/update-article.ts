import { saveArticle } from "@/features/articles/editing/queries/save-article.query";
import {
  type ListingProblem,
  findListingProblem,
} from "@/features/articles/listing-problems";
import {
  lockArticle,
  readArticleTags,
} from "@/features/articles/queries/articles.query";
import {
  type ArticleDetail,
  toArticleDetail,
} from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

type MissingArticle = {
  /** どの結果か。 */
  readonly _tag: "Missing";
};

type StaleArticle = {
  /** どの結果か。 */
  readonly _tag: "Stale";
};

type SavedArticle = {
  /** どの結果か。 */
  readonly _tag: "Saved";
  /** 書き換えた記事。 */
  readonly article: ArticleDetail;
};

const MISSING: MissingArticle = { _tag: "Missing" };
const STALE: StaleArticle = { _tag: "Stale" };

/** 記事の内容を、元にした後に書き換わっていなければ書き換える procedure。 */
export const updateArticle = adminProcedures.articles.update.handler(
  async ({ context, errors, input }) => {
    const datetime = input.datetime === null ? null : new Date(input.datetime);

    const result = await context.db.transaction(
      async (
        tx,
      ): Promise<
        MissingArticle | StaleArticle | ListingProblem | SavedArticle
      > => {
        const existing = await lockArticle(tx, input.id);

        if (existing === undefined) {
          return MISSING;
        }

        if (
          existing.updatedAt.getTime() !== Date.parse(input.baseUpdatedAt) // 開いたままのほかのタブや端末が、古い内容で上書きしないため
        ) {
          return STALE;
        }

        const problem =
          existing.status === "draft"
            ? undefined
            : await findListingProblem(tx, input);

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
      case "Stale":
        throw errors.STALE();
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
