import { type IncompleteArticleField, articleSlug } from "@analemma/contract";

import {
  type LockedArticle,
  isSlugTaken,
} from "@/features/articles/editing/queries/save-article.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 公開中・非公開にする記事の、slug・タイトル・日時。 */
export type ListingContent = Pick<
  LockedArticle,
  "id" | "slug" | "title" | "datetime"
>;

/** 公開中・非公開の記事に、足りないか書式の合わない項目があること。 */
export type IncompleteArticle = {
  /** どの結果か。 */
  readonly _tag: "Incomplete";
  /** 足りないか、書式の合わない項目。 */
  readonly fields: IncompleteArticleField[];
};

/** slug を、ほかの公開中・非公開の記事が使っていること。 */
export type SlugTaken = {
  /** どの結果か。 */
  readonly _tag: "SlugTaken";
};

/** 記事を公開中・非公開にできない理由。 */
export type ListingProblem = IncompleteArticle | SlugTaken;

const SLUG_TAKEN: SlugTaken = { _tag: "SlugTaken" };

/** 公開中・非公開の記事に、足りないか書式の合わない項目を挙げる。 */
export const incompleteFields = ({
  slug,
  title,
  datetime,
}: Omit<ListingContent, "id">): IncompleteArticleField[] => {
  const checks: readonly (readonly [IncompleteArticleField, boolean])[] = [
    ["slug", slug === null || !articleSlug.safeParse(slug).success],
    ["title", title === null],
    ["datetime", datetime === null],
  ];

  return checks.filter(([, isMissing]) => isMissing).map(([field]) => field);
};

/** 記事を公開中・非公開にできない理由を探し、無ければ undefined を返す。 */
export const findListingProblem = async (
  db: DatabaseExecutor,
  content: ListingContent,
): Promise<ListingProblem | undefined> => {
  const { id, slug } = content;
  const fields = incompleteFields(content);

  if (slug === null || fields.length > 0) {
    return { _tag: "Incomplete", fields };
  }

  return (await isSlugTaken(db, { id, slug })) ? SLUG_TAKEN : undefined;
};
