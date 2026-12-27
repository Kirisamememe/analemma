import {
  notifyManager,
  type Query,
  type QueryClient,
  useQueryClient,
} from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import type { QueryRetry } from "./server-state";

import { isUnauthorized } from "@/api/api-errors";

type Keys = readonly (readonly unknown[])[];

const hasFailedRefresh = ({ state }: Query): boolean =>
  state.data !== undefined &&
  state.status === "error" &&
  !isUnauthorized(state.error) &&
  state.fetchMeta?.fetchMore?.direction !== "forward"; // 続きの読み込みの失敗は、一覧の下で知らせる

const findFailures = (client: QueryClient, keys: Keys): Query[] =>
  keys.flatMap((queryKey) =>
    client
      .getQueryCache()
      .findAll({ queryKey, type: "active", predicate: hasFailedRefresh }),
  );

/** 表示している取得のどれかを取り直せず、前のデータを出しているときに、やり直す操作を返す。 */
export const useRefreshFailure = (keys: Keys): QueryRetry | undefined => {
  const client = useQueryClient();

  const status = useSyncExternalStore(
    (onChange) =>
      client.getQueryCache().subscribe(notifyManager.batchCalls(onChange)),
    () => {
      const failures = findFailures(client, keys);

      if (failures.length === 0) return "none";

      return failures.some(({ state }) => state.fetchStatus !== "idle")
        ? "retrying"
        : "failed";
    },
  );

  if (status === "none") return undefined;

  return {
    isRetrying: status === "retrying",
    retry: () => {
      for (const { queryKey } of findFailures(client, keys)) {
        void client.refetchQueries(
          { queryKey, exact: true },
          { cancelRefetch: false },
        );
      }
    },
  };
};
