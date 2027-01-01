import { articleListStatus } from "@analemma/contract";

import {
  type ArticleListOptions,
  normalizeArticleFilter,
} from "@/features/articles/list/logic/article-filter";
import { type ListSearch, readListSearch } from "@/routes/logic/list-search";

/** URL の並び順と状態とタグを、記事の一覧の条件にそろえる。 */
export const articleSearch = (search: ListSearch): ArticleListOptions =>
  normalizeArticleFilter({
    ...readListSearch(search, articleListStatus.options),
    ...(search.order === "published" && { order: "published" }),
  });
