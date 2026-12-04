import type { ApiClient, ApiOutputs } from "@/api/api-types";

/** ページモジュールの一覧の、query のキー。 */
export const PAGE_MODULES_QUERY_KEY = ["admin", "pageModules", "list"] as const;

/** 一覧に出す、1つのページモジュール。 */
export type PageModuleSummary =
  ApiOutputs["admin"]["pageModules"]["list"]["pageModules"][number];

/** ページモジュールの一覧を読む。 */
export const loadPageModules = (api: ApiClient) => api.admin.pageModules.list();
