import { KINDS_QUERY_KEY, loadKinds } from "../queries/kinds-query";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";

/** ページモジュールで使う種類の一覧を読む。 */
export const useKinds = () => {
  const { api } = useAppContext();

  return useApiQuery({ key: KINDS_QUERY_KEY, load: () => loadKinds(api) });
};
