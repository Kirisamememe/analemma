import {
  type ListedFieldsCheck,
  type ListedFieldsInput,
  checkListedFields,
} from "@analemma/contract";

import { isSlugTaken } from "@/features/articles/editing/queries/save-article.query";
import type { ArticleRow } from "@/features/articles/queries/articles.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 公開中・非公開にする記事の ID と、slug・タイトル・日時。 */
export type ListingContent = Pick<ArticleRow, "id"> & ListedFieldsInput;

/** 公開中・非公開の記事に、足りないか書式の合わない項目があること。 */
export type IncompleteArticle = Extract<
  ListedFieldsCheck,
  Record<"_tag", "Incomplete">
>;

/** slug を、ほかの公開中・非公開の記事が使っていること。 */
export type SlugTaken = {
  /** どの結果か。 */
  readonly _tag: "SlugTaken";
};

/** 記事を公開中・非公開にできない理由。 */
export type ListingProblem = IncompleteArticle | SlugTaken;

const SLUG_TAKEN: SlugTaken = { _tag: "SlugTaken" };

/** 記事を公開中・非公開にできない理由を探し、無ければ undefined を返す。 */
export const findListingProblem = async (
  db: DatabaseExecutor,
  { id, slug, title, datetime }: ListingContent,
): Promise<ListingProblem | undefined> => {
  const check = checkListedFields({ slug, title, datetime });

  if (check._tag === "Incomplete") {
    return check;
  }

  return (await isSlugTaken(db, { id, slug: check.values.slug }))
    ? SLUG_TAKEN
    : undefined;
};
