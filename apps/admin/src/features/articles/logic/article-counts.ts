import type { ArticleListStatus } from "@analemma/contract";

import type { ArticleSummary } from "../queries/articles-query";
import {
  type ArticleListOptions,
  matchesArticleStatus,
  matchesArticleTags,
} from "./article-filter";

import type { CountedTag } from "@/components/list-filters/logic/tag-choices";
import type { Tag } from "@/queries/tags-query";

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

const compareByCountThenId = (left: CountedTag, right: CountedTag): number => {
  if (left.count !== right.count) return right.count - left.count;

  if (left.id === right.id) return 0;

  return left.id < right.id ? -1 : 1;
};

/** 記事の一覧で使うタグを、固定タグは元の順のまま前に、普通のタグは記事の件数の多い順(同数は ID 昇順)に並べる。 */
export const sortArticleTags = (
  tags: readonly Pick<Tag, "id" | "name" | "pinned">[],
  byTag: ReadonlyMap<string, number>,
): CountedTag[] => {
  const counted = tags.map(({ id, name, pinned }) => ({
    id,
    name,
    pinned,
    count: byTag.get(id) ?? 0,
  }));

  const pinned = counted.filter((tag) => tag.pinned);

  const regular = counted
    .filter((tag) => !tag.pinned)
    .toSorted(compareByCountThenId);

  return [...pinned, ...regular];
};
