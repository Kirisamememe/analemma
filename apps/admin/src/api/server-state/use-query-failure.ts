import {
  notifyManager,
  type Query,
  type QueryClient,
  useQueryClient,
} from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import type { QueryRetry } from "./server-state";

import { isUnauthorized } from "@/api/api-errors";

type FailureOptions = {
  /** 失敗を調べる取得のキー。 */
  readonly keys: readonly (readonly unknown[])[];
  /** 取り直しの失敗だけを調べるか、最初の取得の失敗も含めるか。 */
  readonly scope: "refresh" | "all";
};

const hasFailedLoad = ({ state }: Query): boolean =>
  state.data === undefined && state.errorUpdateCount > 0;

const hasFailedRefresh = ({ state }: Query): boolean =>
  state.data !== undefined &&
  state.status === "error" &&
  !isUnauthorized(state.error) &&
  state.fetchMeta?.fetchMore?.direction !== "forward"; // 続きの読み込みの失敗は、一覧の下で知らせる

const findFailures = (
  client: QueryClient,
  { keys, scope }: FailureOptions,
): Query[] =>
  keys.flatMap((queryKey) =>
    client.getQueryCache().findAll({
      queryKey,
      type: "active",
      predicate: (query) =>
        hasFailedRefresh(query) || (scope === "all" && hasFailedLoad(query)),
    }),
  );

/** 表示している取得のどれかに失敗しているときに、失敗したものをまとめてやり直す操作を返す。 */
export const useQueryFailure = (
  options: FailureOptions,
): QueryRetry | undefined => {
  const client = useQueryClient();

  const status = useSyncExternalStore(
    (onChange) =>
      client.getQueryCache().subscribe(notifyManager.batchCalls(onChange)),
    () => {
      const failures = findFailures(client, options);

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
      for (const { queryKey } of findFailures(client, options)) {
        void client.refetchQueries(
          { queryKey, exact: true },
          { cancelRefetch: false },
        );
      }
    },
  };
};
