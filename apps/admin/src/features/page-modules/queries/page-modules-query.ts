import type { ApiClient, ApiOutputs } from "@/api/api-types";

/** ページモジュールの一覧の、query のキー。 */
export const PAGE_MODULES_QUERY_KEY = ["admin", "pageModules", "list"] as const;

/** ページモジュールで使う種類の一覧と定義の query に共通するキー。 */
export const PAGE_MODULE_KINDS_KEY = ["admin", "pageModules", "kinds"] as const;

/** ページモジュール内で種類の一覧と定義を新しく取り直さずに使う期間(ミリ秒)。 */
export const KIND_STALE_TIME = 15 * 60_000;

/** 種類の一覧の query のキー。 */
export const KINDS_QUERY_KEY = [...PAGE_MODULE_KINDS_KEY, "list"] as const;

/** 名前で取得する種類の定義の query のキー。 */
export const kindQueryKey = (name: string | undefined) =>
  [...PAGE_MODULE_KINDS_KEY, "get", name] as const;

/** 一覧に出す、1つのページモジュール。 */
export type PageModuleSummary =
  ApiOutputs["admin"]["pageModules"]["list"]["pageModules"][number];

/** ページモジュールの一覧を読む。 */
export const loadPageModules = (api: ApiClient) => api.admin.pageModules.list();

/** 種類の一覧を読む。 */
export const loadKinds = (api: ApiClient) => api.admin.kinds.list();
