import { articleListStatus } from "@analemma/contract";

import {
  type ListSearch,
  readListSearch,
} from "@/components/list-filters/logic/list-search";
import {
  type ArticleListOptions,
  normalizeArticleFilter,
} from "@/features/articles/logic/article-filter";

/** URL の並び順と状態とタグを、記事の一覧の条件にそろえる。 */
export const articleSearch = (search: ListSearch): ArticleListOptions =>
  normalizeArticleFilter({
    ...readListSearch(search, articleListStatus.options),
    ...(search.order === "published" && { order: "published" }),
  });
