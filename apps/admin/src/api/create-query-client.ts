import {
  MutationCache,
  notifyManager,
  QueryCache,
  type QueryCacheNotifyEvent,
  QueryClient,
} from "@tanstack/react-query";

import { isUnauthorized } from "@/api/api-errors";

/** query client を作るときに渡す値。 */
export type QueryClientOptions = {
  /** API がセッションの無いことを返したときに呼ぶ関数。 */
  readonly onUnauthorized: (queryClient: QueryClient) => void;
};

const MAX_RETRIES = 2;

notifyManager.setScheduler(queueMicrotask);

type CachedQuery = QueryCacheNotifyEvent["query"];

const isUnused = (query: CachedQuery): boolean =>
  query.getObserversCount() === 0;

const releaseUnusedQueries = (queryCache: QueryCache): void => {
  const outdated = new WeakSet<CachedQuery>(); // server のデータを変えてから、まだ取り直せていない取得

  const release = (query: CachedQuery): void => {
    const { status } = query.state;

    if (query.state.data === undefined) {
      if (status === "error") queryCache.remove(query); // 開き直したときは、失敗ではなく読み込み中から始める

      return;
    }

    if (outdated.has(query)) {
      query.setState({
        data: undefined,
        status: "pending",
        error: null,
        errorUpdateCount: 0,
      });
    } else if (status === "error") {
      query.setState({ status: "success", error: null });
    }
  };

  queryCache.subscribe((event) => {
    const { query } = event;

    if (event.type === "observerRemoved") {
      setTimeout(() => {
        if (!isUnused(query)) return;

        if (query.options.gcTime === 0) {
          queryCache.remove(query); // 取得の途中でも、使う画面の無いデータを持たない
        } else {
          release(query);
        }
      }, 0);
    }

    if (event.type !== "updated") return;

    if (event.action.type === "invalidate") outdated.add(query);

    if (event.action.type === "success") outdated.delete(query);

    if (event.action.type === "error" && !outdated.has(query)) {
      query.setState({ isInvalidated: false }); // 取り直しに失敗しただけのデータを、変更が反映されていないものと区別する
    }

    if (isUnused(query) && query.options.gcTime !== 0) release(query);
  });
};

/** 管理画面の、server の状態を持つ query client を作る。 */
export const createQueryClient = ({
  onUnauthorized,
}: QueryClientOptions): QueryClient => {
  const onError = (error: Error): void => {
    if (isUnauthorized(error)) {
      onUnauthorized(queryClient);
    }
  };

  const queryCache = new QueryCache({ onError });

  releaseUnusedQueries(queryCache);

  const queryClient: QueryClient = new QueryClient({
    queryCache,
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        gcTime: 0, // 閲覧用の画面のデータだけ、`app/view-data.ts` で残す
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        networkMode: "always",
        retry: (failures, error) =>
          !isUnauthorized(error) && failures < MAX_RETRIES,
      },
      mutations: { gcTime: 0, retry: false, networkMode: "always" },
    },
  });

  return queryClient;
};
