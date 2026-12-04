import type { ArticleListStatus, TagFilter } from "@analemma/contract";

import type { ArticleSummary } from "../queries/articles-query";

import { normalizeStatuses } from "@/components/list-filters/logic/statuses";
import { normalizeTagFilter } from "@/components/list-filters/logic/tag-filter";

/** 記事の一覧の並び順と、状態とタグの絞り込み。 */
export type ArticleListOptions = Readonly<TagFilter> & {
  /** 並び順(省くと執筆順)。 */
  readonly order?: "published" | undefined;
  /** 選んだ状態(省くとすべて)。 */
  readonly statuses?: ArticleListStatus[] | undefined;
};

/** 現在の一覧の条件をもとに並び順と絞り込みを選び直す関数。 */
export type ChangeArticleList = (
  update: (current: ArticleListOptions) => ArticleListOptions,
) => void;

/** 絞り込みと並び順を正規化する。 */
export const normalizeArticleFilter = (
  next: ArticleListOptions,
): ArticleListOptions => {
  const statuses = normalizeStatuses(next.statuses);

  return {
    ...normalizeTagFilter(next),
    ...(statuses !== undefined && { statuses }),
    ...(next.order === "published" && { order: "published" }),
  };
};

/** タグか状態で記事を絞り込んでいるか。 */
export const isArticleFiltered = ({
  tags,
  statuses,
}: ArticleListOptions): boolean => tags !== undefined || statuses !== undefined;

/** 記事が、選んだ状態の条件に合うか。 */
export const matchesArticleStatus = (
  { status }: Pick<ArticleSummary, "status">,
  statuses: ArticleListOptions["statuses"],
): boolean =>
  statuses === undefined || statuses.length === 0 || statuses.includes(status);

/** 記事が、選んだタグの条件に合うか。 */
export const matchesArticleTags = (
  { tags }: Pick<ArticleSummary, "tags">,
  { tags: selected, match }: Pick<ArticleListOptions, "tags" | "match">,
): boolean => {
  if (selected === undefined) return true;

  if (selected === "untagged") return tags.length === 0;

  if (selected.length === 0) return true;

  const ids = new Set(tags.map(({ id }) => id));

  return match === "all"
    ? selected.every((id) => ids.has(id))
    : selected.some((id) => ids.has(id));
};

const newestFirst = (left: string | null, right: string | null): number => {
  if (left === right) return 0;

  if (left === null) return 1;

  if (right === null) return -1;

  return Date.parse(right) - Date.parse(left);
};

/** 選んだ状態とタグに合う記事を、選んだ並び順で取り出す。 */
export const filterAndSortArticles = (
  articles: readonly ArticleSummary[],
  options: ArticleListOptions,
): ArticleSummary[] => {
  const filtered = articles.filter(
    (article) =>
      matchesArticleStatus(article, options.statuses) &&
      matchesArticleTags(article, options),
  );

  if (options.order !== "published") return filtered;

  return filtered.toSorted((left, right) =>
    newestFirst(left.publishedAt, right.publishedAt),
  );
};
