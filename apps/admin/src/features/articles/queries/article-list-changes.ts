import type { ApiCache } from "@/api/server-state/api-cache";
import type { UpdatedArticle } from "@/features/articles/queries/article-actions";
import {
  ALL_ARTICLES_KEY,
  LISTED_ARTICLES_KEY,
} from "@/queries/article-list-keys";
import type { ArticleLists, ArticleSummary } from "@/queries/articles-query";

type ChangeLists = (lists: ArticleLists) => ArticleLists;

type ListedAt = Pick<ArticleSummary, "id" | "datetime">;

/** 取得済みの記事の一覧のすべてに、公開中か非公開の記事の変更を反映する。 */
export const updateArticleLists = async (
  { update }: Pick<ApiCache, "update">,
  apply: ChangeLists,
): Promise<void> => {
  await Promise.all([
    update(ALL_ARTICLES_KEY, apply),
    update(LISTED_ARTICLES_KEY, apply),
  ]);
};

/** 公開中・非公開の記事から1つを外す。 */
export const dropArticle =
  (id: string): ChangeLists =>
  (lists) => ({
    ...lists,
    articles: lists.articles.filter((article) => article.id !== id),
  });

/** 下書きから1つを外す。 */
export const dropDraft =
  (id: string): ChangeLists =>
  (lists) => ({
    ...lists,
    drafts: lists.drafts.filter((draft) => draft.id !== id),
  });

const isListedBefore = (left: ListedAt, right: ListedAt): boolean => {
  const difference = Date.parse(left.datetime) - Date.parse(right.datetime);

  return difference === 0 ? left.id > right.id : difference > 0;
};

/** 公開中か非公開にした下書きを、server が返す順で記事の一覧に移す。 */
export const moveDraftToArticles =
  (article: UpdatedArticle): ChangeLists =>
  (lists) => {
    const draft = lists.drafts.find(({ id }) => id === article.id);

    if (draft === undefined) return lists;

    const at = lists.articles.findIndex((other) =>
      isListedBefore(article, other),
    );

    return {
      articles: lists.articles.toSpliced(
        at === -1 ? lists.articles.length : at,
        0,
        { ...article, cover: draft.cover },
      ),
      drafts: lists.drafts.filter(({ id }) => id !== article.id),
    };
  };
