import { useAppContext } from "@/api/app-context";

/** ページモジュールの一覧を読む関数。 */
export const useLoadPages = () => {
  const { api } = useAppContext();
  const { admin } = api;

  return async () => admin.pageModules.list();
};
