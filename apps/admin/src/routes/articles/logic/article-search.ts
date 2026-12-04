import { articleListStatus, tagId } from "@analemma/contract";

import {
  type ArticleListOptions,
  normalizeArticleFilter,
} from "@/features/articles/logic/article-filter";

/** URL の並び順と状態とタグを、記事の一覧の条件にそろえる。 */
export const articleSearch = (
  search: Partial<Record<"order" | "statuses" | "tags" | "match", unknown>>,
): ArticleListOptions => {
  const source = Array.isArray(search.tags) ? search.tags : [search.tags];

  const ids = source.flatMap((value: unknown) => {
    const id = tagId.safeParse(value);

    return id.success ? [id.data] : [];
  });

  const statuses = Array.isArray(search.statuses)
    ? search.statuses
    : [search.statuses];

  return normalizeArticleFilter({
    statuses: statuses.flatMap((value: unknown) => {
      const status = articleListStatus.safeParse(value);

      return status.success ? [status.data] : [];
    }),
    tags: search.tags === "untagged" ? "untagged" : ids,
    ...(search.match === "all" && { match: "all" }),
    ...(search.order === "published" && { order: "published" }),
  });
};
