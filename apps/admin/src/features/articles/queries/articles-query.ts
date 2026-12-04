import type { ApiClient, ApiOutputs } from "@/api/api-types";

/** 記事の一覧に出す、公開中か非公開の記事。 */
export type ArticleSummary =
  ApiOutputs["admin"]["articles"]["list"]["articles"][number];

/** 下書きの棚に出す、書き出しの付いた下書き。 */
export type DraftSummary =
  ApiOutputs["admin"]["articles"]["drafts"]["drafts"][number];

/** 公開中と非公開の記事の一覧の query のキー。 */
export const ARTICLES_QUERY_KEY = ["admin", "articles", "list"] as const;

/** 下書きの一覧の query のキー。 */
export const DRAFTS_QUERY_KEY = ["admin", "articles", "drafts"] as const;

/** 公開中と非公開の記事の一覧を読む。 */
export const loadArticles = (api: ApiClient) => api.admin.articles.list();

/** 下書きの一覧を読む。 */
export const loadDrafts = (api: ApiClient) => api.admin.articles.drafts();
