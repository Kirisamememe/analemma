import type { ApiClient, ApiOutputs } from "@/api/api-types";
import type { ApiCache } from "@/api/server-state/api-cache";
import {
  ALL_ARTICLES_KEY,
  LISTED_ARTICLES_KEY,
} from "@/queries/article-list-keys";
import { waitForLeavingSaves } from "@/queries/leaving-saves";

/** 公開中・非公開の記事と、下書きの一覧。 */
export type ArticleLists = ApiOutputs["admin"]["articles"]["list"];

/** 公開中か非公開の記事。 */
export type ArticleSummary = ArticleLists["articles"][number];

/** 下書きの棚に出す、書き出しの付いた下書き。 */
export type DraftSummary = ArticleLists["drafts"][number];

/** 閉じた編集の画面の保存を待ってから、公開中・非公開の記事と、下書きの一覧を読む。 */
export const loadAllArticles = async (
  api: ApiClient,
): Promise<ArticleLists> => {
  await waitForLeavingSaves(api);

  return api.admin.articles.list({});
};

/** 閉じた編集の画面の保存を待ってから、下書きを除いた記事の一覧を読む。 */
export const loadListedArticles = async (
  api: ApiClient,
): Promise<ArticleLists> => {
  await waitForLeavingSaves(api);

  return api.admin.articles.list({ excludesDrafts: true });
};

/** 下書きの一覧から1つを外し、残りの下書きの参照を保つ。 */
export const dropDraft =
  (id: string) =>
  (lists: ArticleLists): ArticleLists => ({
    ...lists,
    drafts: lists.drafts.filter((draft) => draft.id !== id),
  });

/** 取得済みの記事の一覧のすべてに、変更を反映する。 */
export const updateArticleLists = async (
  { update }: Pick<ApiCache, "update">,
  apply: (lists: ArticleLists) => ArticleLists,
): Promise<void> => {
  await Promise.all([
    update(ALL_ARTICLES_KEY, apply),
    update(LISTED_ARTICLES_KEY, apply),
  ]);
};
