import {
  type ListingProblem,
  findListingProblem,
} from "@/features/articles/editing/listing-problems";
import { lockArticle } from "@/features/articles/editing/queries/save-article.query";
import {
  type PublishChange,
  setPublished,
} from "@/features/articles/publishing/queries/set-published.query";
import { readArticleTags } from "@/features/articles/queries/articles.query";
import {
  type ListedArticleSummary,
  toListedArticleSummary,
} from "@/features/articles/to-article";
import type { DatabaseExecutor } from "@/platform/database";

/** 記事を公開中か非公開にした結果。 */
export type ListingChange =
  | {
      /** 記事が無かった。 */
      readonly _tag: "Missing";
    }
  | ListingProblem
  | {
      /** 公開中か非公開にした。 */
      readonly _tag: "Changed";
      /** 変えた後の記事。 */
      readonly article: ListedArticleSummary;
    };

/** 記事を公開中か非公開にする。 */
export const changeListing = async (
  db: DatabaseExecutor,
  change: PublishChange,
): Promise<ListingChange> => {
  const existing = await lockArticle(db, change.id);

  if (existing === undefined) {
    return { _tag: "Missing" };
  }

  const problem =
    existing.status === "draft"
      ? await findListingProblem(db, {
          ...existing,
          datetime: existing.datetime?.toISOString() ?? null,
        })
      : undefined;

  if (problem !== undefined) {
    return problem;
  }

  const tags = await readArticleTags(db, existing.id);
  const row = await setPublished(db, change);

  return row === undefined
    ? { _tag: "Missing" }
    : { _tag: "Changed", article: toListedArticleSummary(row, tags) };
};
