import type { ArticleListStatus } from "@analemma/contract";

import {
  type ArticleListOptions,
  matchesArticleStatus,
  matchesArticleTags,
} from "../../logic/article-filter";

import type { ArticleSummary } from "@/queries/articles-query";

/** 下書きでない記事の、タグごとの件数。 */
export type ArticleTagCounts = {
  /** タグで絞り込まないときの件数。 */
  readonly total: number;
  /** タグの付いていない件数。 */
  readonly untagged: number;
  /** タグごとの件数。 */
  readonly byTag: ReadonlyMap<string, number>;
};

/** 選んだタグの条件に対する、一致条件と状態ごとの件数。 */
export type ArticleConditionCounts = {
  /** 選んだタグの一致条件ごとの件数。 */
  readonly byMatch: {
    /** 選んだタグのいずれかを含む件数。 */
    readonly any: number;
    /** 選んだタグをすべて含む件数。 */
    readonly all: number;
  };
  /** タグの条件で絞り込んだ、状態ごとの件数。 */
  readonly byStatus: Readonly<Record<ArticleListStatus, number>>;
};

const countBy = <Key>(keys: readonly Key[]): Map<Key, number> => {
  const counts = new Map<Key, number>();

  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);

  return counts;
};

/** 下書きでない記事を、タグごとに数える。 */
export const countArticleTags = (
  articles: readonly ArticleSummary[],
): ArticleTagCounts => ({
  total: articles.length,
  untagged: articles.filter((article) => article.tags.length === 0).length,
  byTag: countBy(
    articles.flatMap((article) => article.tags.map(({ id }) => id)),
  ),
});

/** 下書きでない記事を、タグの一致条件と状態ごとに数える。 */
export const countArticleConditions = (
  articles: readonly ArticleSummary[],
  {
    tags,
    match,
    statuses,
  }: Pick<ArticleListOptions, "tags" | "match" | "statuses">,
): ArticleConditionCounts => {
  const tagged = articles.filter((article) =>
    matchesArticleTags(article, { tags, match }),
  );

  const byStatusCounts = countBy(tagged.map(({ status }) => status));

  const inStatus = articles.filter((article) =>
    matchesArticleStatus(article, statuses),
  );

  return {
    byMatch: {
      any: inStatus.filter((article) => matchesArticleTags(article, { tags }))
        .length,
      all: inStatus.filter((article) =>
        matchesArticleTags(article, { tags, match: "all" }),
      ).length,
    },
    byStatus: {
      published: byStatusCounts.get("published") ?? 0,
      unpublished: byStatusCounts.get("unpublished") ?? 0,
    },
  };
};
