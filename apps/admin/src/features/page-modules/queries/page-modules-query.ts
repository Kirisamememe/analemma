import type { ApiClient, ApiOutputs } from "@/api/api-types";
import type { ApiCache } from "@/api/server-state/api-cache";
import { TAG_USAGE_KEY } from "@/queries/tags-query";

/** ページモジュールの一覧の、query のキー。 */
export const PAGE_MODULES_QUERY_KEY = ["admin", "pageModules", "list"] as const;

/** 一覧に出す、1つのページモジュール。 */
export type PageModuleSummary =
  ApiOutputs["admin"]["pageModules"]["list"]["pageModules"][number];

/** ページモジュールの一覧を読む。 */
export const loadPageModules = (api: ApiClient) => api.admin.pageModules.list();

/** ページモジュールの作成・保存・削除を、一覧とタグの使用件数に反映する。 */
export const refreshPageModules = async ({
  refresh,
}: Pick<ApiCache, "refresh">): Promise<void> => {
  await Promise.all([refresh(PAGE_MODULES_QUERY_KEY), refresh(TAG_USAGE_KEY)]);
};
