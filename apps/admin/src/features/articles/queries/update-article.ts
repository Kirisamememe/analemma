import {
  type IncompleteArticleField,
  checkListedFields,
} from "@analemma/contract";

import type { ApiClient, ApiInputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 公開中・非公開の記事を書き換えた結果。 */
export type ArticleUpdate =
  | {
      /** 書き換えられた。 */
      readonly _tag: "Saved";
      /** 書き換えた後の、記事の最終更新日時。 */
      readonly updatedAt: string;
    }
  | {
      /** slug・タイトル・日時のどれかが、足りないか書式に合わなかった。 */
      readonly _tag: "Incomplete";
      /** 足りないか、書式に合わない欄の名前。 */
      readonly fields: readonly IncompleteArticleField[];
    }
  | Readonly<Record<"_tag", "Stale" | "SlugTaken">>;

const REFUSED_CODES = { STALE: "Stale", SLUG_TAKEN: "SlugTaken" } as const;

/** 記事の内容を確かめ、元にした最終更新日時と一緒に server へ送る。 */
export const updateArticle = async (
  api: ApiClient,
  input: ApiInputs["admin"]["articles"]["update"],
): Promise<ArticleUpdate> => {
  const check = checkListedFields(input);

  if (check._tag === "Incomplete") return check; // 送る前に止める

  const result = await callApi(api.admin.articles.update(input), [
    "STALE",
    "SLUG_TAKEN",
    "INCOMPLETE_ARTICLE",
  ]);

  if (result._tag === "Succeeded") {
    return { _tag: "Saved", updatedAt: result.data.updatedAt };
  }

  const { error } = result;

  return error.code === "INCOMPLETE_ARTICLE"
    ? { _tag: "Incomplete", fields: error.data.fields }
    : { _tag: REFUSED_CODES[error.code] };
};
