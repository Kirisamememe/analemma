import type { ApiClient } from "@/api/api-types";

/** ページモジュールの一覧を読む。 */
export const loadPages = (api: ApiClient) => api.admin.pageModules.list();
