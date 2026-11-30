import type { AppContext } from "@/api/app-context";

/** ページモジュールの一覧を読む。 */
export const loadPagesFrom = ({ api: client }: AppContext) =>
  client.admin.pageModules.list();
