import type { ApiClient, ApiOutputs } from "@/api/api-types";
import { waitForLeavingSaves } from "@/queries/leaving-saves";

/** 公開中・非公開の記事と、下書きの一覧。 */
export type ArticleLists = ApiOutputs["admin"]["articles"]["list"];

/** 公開中か非公開の記事。 */
export type ArticleSummary = ArticleLists["articles"][number];

/** 下書きの一覧に出す、本文の冒頭(`opening`)を持つ下書き。 */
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
