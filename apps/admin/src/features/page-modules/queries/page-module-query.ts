import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 編集するページモジュールの、query のキー。 */
export const pageModuleQueryKey = (id: string) =>
  ["admin", "pageModules", "get", id] as const;

/** 同じページモジュールへの書き込みを、送った順に1つずつ送るための scope。 */
export const pageModuleScope = (id: string): string => `page-module:${id}`;

/** 編集するページモジュールを読む(無ければ NOT_FOUND の結果を返す)。 */
export const loadPageModule = (api: ApiClient, id: string) =>
  callApi(api.admin.pageModules.get({ id }), ["NOT_FOUND"]);

/** 編集するページモジュールを読んだ結果。 */
export type LoadedPageModule = Awaited<ReturnType<typeof loadPageModule>>;
