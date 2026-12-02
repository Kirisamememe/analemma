import { useAppContext } from "@/api/app-context";

/** ページモジュールの一覧を読む関数。 */
export const useLoadPageList = () => {
  const {
    api: { admin },
  } = useAppContext();

  return async () => admin.pageModules.list();
};
