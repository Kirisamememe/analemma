import type { ApiClient, ApiOutputs } from "@/api/api-types";
import { waitForLeavingSaves } from "@/features/articles/queries/leaving-saves";

/** 記事の一覧に出す、公開中か非公開の記事。 */
export type ArticleSummary =
  ApiOutputs["admin"]["articles"]["list"]["articles"][number];

/** 下書きの棚に出す、書き出しの付いた下書き。 */
export type DraftSummary =
  ApiOutputs["admin"]["articles"]["drafts"]["drafts"][number];

/** 閉じた編集の画面の保存を待ってから、公開中と非公開の記事の一覧を読む。 */
export const loadArticles = async (api: ApiClient) => {
  await waitForLeavingSaves(api);

  return api.admin.articles.list();
};

/** 閉じた編集の画面の保存を待ってから、下書きの一覧を読む。 */
export const loadDrafts = async (api: ApiClient) => {
  await waitForLeavingSaves(api);

  return api.admin.articles.drafts();
};
