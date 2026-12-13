import type { ApiClient, ApiInputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 下書きを server に保存した結果。 */
export type DraftWrite =
  | {
      /** 保存できた。 */
      readonly _tag: "Saved";
      /** 保存した後の、記事の最終更新日時。 */
      readonly updatedAt: string;
    }
  | Readonly<Record<"_tag", "NotDraft" | "Stale" | "Failed">>;

const FAILED_CODES = { NOT_DRAFT: "NotDraft", STALE: "Stale" } as const;

/** 下書きの内容を、元にした最終更新日時と一緒に server に保存する。 */
export const saveDraft = async (
  api: ApiClient,
  input: ApiInputs["admin"]["articles"]["saveDraft"],
): Promise<DraftWrite> => {
  try {
    const result = await callApi(api.admin.articles.saveDraft(input), [
      "NOT_DRAFT",
      "STALE",
    ]);

    return result._tag === "Succeeded"
      ? { _tag: "Saved", updatedAt: result.data.updatedAt }
      : { _tag: FAILED_CODES[result.code] };
  } catch {
    return { _tag: "Failed" }; // セッション切れでもログインの画面に移さず、書きかけを画面に残す
  }
};
