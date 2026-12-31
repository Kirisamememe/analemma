import type { IncompleteArticleField } from "@analemma/contract";

import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** プレビューで確かめた記事を公開した結果。 */
export type ArticlePublication =
  | {
      /** slug・タイトル・日時のどれかが、足りないか書式に合わなかった。 */
      readonly _tag: "Incomplete";
      /** 足りないか、書式に合わない欄の名前。 */
      readonly fields: readonly IncompleteArticleField[];
    }
  | Readonly<Record<"_tag", "Published" | "SlugTaken" | "NotFound">>;

const REFUSED_CODES = {
  SLUG_TAKEN: "SlugTaken",
  NOT_FOUND: "NotFound",
} as const;

/** server に保存してある内容で、記事を公開する。 */
export const publishEditedArticle = async (
  api: ApiClient,
  id: string,
): Promise<ArticlePublication> => {
  const result = await callApi(api.admin.articles.publish({ id }), [
    "INCOMPLETE_ARTICLE",
    "SLUG_TAKEN",
    "NOT_FOUND",
  ]);

  if (result._tag === "Succeeded") return { _tag: "Published" };

  const { error } = result;

  return error.code === "INCOMPLETE_ARTICLE"
    ? { _tag: "Incomplete", fields: error.data.fields }
    : { _tag: REFUSED_CODES[error.code] };
};
