import type { ApiClient, ApiOutputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 編集の画面で開く、本文を含む記事。 */
export type ArticleDetail = ApiOutputs["admin"]["articles"]["get"];

/** 本文を含む記事の query のキー。 */
export const articleQueryKey = (id: string) =>
  ["admin", "articles", "detail", id] as const;

/** 本文を含む記事を読む(無ければ NOT_FOUND の結果を返す)。 */
export const loadArticle = (api: ApiClient, id: string) =>
  callApi(api.admin.articles.get({ id }), ["NOT_FOUND"]);
