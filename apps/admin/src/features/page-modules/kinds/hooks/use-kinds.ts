import {
  KIND_STALE_TIME,
  KINDS_QUERY_KEY,
  loadKinds,
} from "../queries/kinds-query";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";

/** ページモジュールで使う種類の一覧を読み、タブ内で使い回す。 */
export const useKinds = () => {
  const { api } = useAppContext();

  return useApiQuery({
    key: KINDS_QUERY_KEY,
    staleTime: KIND_STALE_TIME,
    onRefreshError: "keepWithRetry",
    load: () => loadKinds(api),
  });
};
