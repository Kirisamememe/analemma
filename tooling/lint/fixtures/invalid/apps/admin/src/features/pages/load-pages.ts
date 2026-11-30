import type { ApiClient as Client } from "@/api/api-types";

/** ページモジュールの一覧を読む。 */
export const loadPages = (client: Client) => client.admin.pageModules.list();
