import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** ページモジュールを削除した結果。 */
export type DeletePageModuleResult = {
  /** どの結果か。 */
  readonly _tag: "Deleted" | "NotFound";
};

/** ページモジュールを削除する。 */
export const deletePageModule = async (
  api: ApiClient,
  id: string,
): Promise<DeletePageModuleResult> => {
  const result = await callApi(api.admin.pageModules.delete({ id }), [
    "NOT_FOUND",
  ]);

  return { _tag: result._tag === "Succeeded" ? "Deleted" : "NotFound" };
};
