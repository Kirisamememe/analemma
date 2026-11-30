import type { ApiClient } from "@/api/api-types";

/** ページモジュールの一覧を読む。 */
export const loadAdminPages = ({ admin }: ApiClient) =>
  admin.pageModules.list();
