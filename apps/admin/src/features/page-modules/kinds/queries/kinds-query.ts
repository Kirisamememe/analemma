import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 種類の一覧の query のキー。 */
export const KINDS_QUERY_KEY = [
  "admin",
  "pageModules",
  "kinds",
  "list",
] as const;

/** 名前で取得する種類の定義の query のキー。 */
export const kindQueryKey = (name: string | undefined) =>
  ["admin", "pageModules", "kinds", "get", name] as const;

/** 種類の一覧を読む。 */
export const loadKinds = (api: ApiClient) => api.admin.kinds.list();

/** 指定した名前の種類の定義を読む。 */
export const loadKind = (api: ApiClient, name: string) =>
  callApi(api.admin.kinds.get({ name }), ["NOT_FOUND"]);
