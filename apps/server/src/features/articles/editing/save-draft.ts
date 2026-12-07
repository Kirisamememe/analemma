import {
  lockArticle,
  saveArticle,
} from "@/features/articles/editing/queries/save-article.query";
import { readArticleTags } from "@/features/articles/queries/articles.query";
import {
  type DraftArticleDetail,
  toDraftArticleDetail,
} from "@/features/articles/to-article";
import { adminProcedures } from "@/procedures";

type MissingArticle = {
  /** どの結果か。 */
  readonly _tag: "Missing";
};

type NotDraft = {
  /** どの結果か。 */
  readonly _tag: "NotDraft";
};

type SavedDraft = {
  /** どの結果か。 */
  readonly _tag: "Saved";
  /** 保存した下書き。 */
  readonly article: DraftArticleDetail;
};

const MISSING: MissingArticle = { _tag: "Missing" };
const NOT_DRAFT: NotDraft = { _tag: "NotDraft" };

/** 下書きの内容を保存する procedure。 */
export const saveDraft = adminProcedures.articles.saveDraft.handler(
  async ({ context, errors, input }) => {
    const datetime = input.datetime === null ? null : new Date(input.datetime);

    const result = await context.db.transaction(
      async (tx): Promise<MissingArticle | NotDraft | SavedDraft> => {
        const existing = await lockArticle(tx, input.id);

        if (existing === undefined) {
          return MISSING;
        }

        if (existing.status !== "draft") {
          return NOT_DRAFT;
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

        return { _tag: "Saved", article: toDraftArticleDetail(row, tags) };
      },
    );

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "NotDraft":
        throw errors.NOT_DRAFT();
      case "Saved":
        context.logger.write({
          level: "info",
          message: "下書きを保存した",
          details: { articleId: result.article.id },
        });

        return result.article;
    }
  },
);
