import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** ページモジュールで使う種類の一覧と定義の query に共通するキー。 */
export const PAGE_MODULE_KINDS_KEY = ["admin", "pageModules", "kinds"] as const;

/** ページモジュール内で種類の一覧と定義を新しく取り直さずに使う期間(ミリ秒)。 */
export const KIND_STALE_TIME = 15 * 60_000;

/** 種類の一覧の query のキー。 */
export const KINDS_QUERY_KEY = [...PAGE_MODULE_KINDS_KEY, "list"] as const;

/** 名前で取得する種類の定義の query のキー。 */
export const kindQueryKey = (name: string | undefined) =>
  [...PAGE_MODULE_KINDS_KEY, "get", name] as const;

/** 種類の一覧を読む。 */
export const loadKinds = (api: ApiClient) => api.admin.kinds.list();

/** 指定した名前の種類の定義を読む。 */
export const loadKind = (api: ApiClient, name: string) =>
  callApi(api.admin.kinds.get({ name }), ["NOT_FOUND"]);
