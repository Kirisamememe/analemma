import {
  skipToken,
  type InfiniteData,
  type Query,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiCache, PageKey, PageUpdate } from "./api-cache";

import { isUnauthorized } from "@/api/api-errors";

type RefreshErrorPolicy = "fail" | "keep" | "keepWithRetry";

type QueryOptions<Data> = {
  /** query のキー。 */
  readonly key: readonly unknown[];
  /** データを取得する関数。 */
  readonly load: (() => Promise<Data>) | undefined;
  /** 取得結果をキャッシュして使い回す期間(ミリ秒)。 */
  readonly staleTime?: number;
  /** キャッシュ済みの値をそのまま使い回してよいかを判定する関数。 */
  readonly canReuse?: (data: Data) => boolean;
  /** 更新に失敗したときの、取得済みの値の扱い。 */
  readonly onRefreshError?: RefreshErrorPolicy;
};

/** 失敗した取得をやり直す操作と状態。 */
export type QueryRetry = {
  /** 取得をやり直す関数。 */
  readonly retry: () => void;
  /** 取得をやり直しているか。 */
  readonly isRetrying: boolean;
};

/** server のデータを読んだ結果。 */
export type ApiQueryResult<Data> =
  | {
      /** どの結果か。 */
      readonly _tag: "Loading";
    }
  | (Record<"_tag", "Failed"> & QueryRetry)
  | {
      /** どの結果か。 */
      readonly _tag: "Loaded";
      /** 取得したデータ。 */
      readonly data: Data;
      /** 前のデータを表示したまま、失敗した更新をやり直す操作。 */
      readonly refreshFailure?: QueryRetry;
    };

type MutationOptions<Input, Data> = {
  /** 同じ対象への送信をほかの画面と共有するキー。 */
  readonly key?: readonly unknown[];
  /** 同じ対象の送信を順に実行する識別子。 */
  readonly scope?: string;
  /** 操作を送る関数。 */
  readonly send: (input: Input) => Promise<Data>;
  /** `send` の Promise が resolve した後に呼ぶ関数。 */
  readonly onSuccess: (data: Data, input: Input) => void | Promise<void>;
  /** 送信か送信後の処理が、セッション切れのほかの失敗で終わったときに呼ぶ関数。 */
  readonly onError?: (input: Input) => void;
};

type MutationResult<Input, Data> = {
  /** 操作を送る関数。 */
  readonly mutate: (input: Input) => void;
  /** 送信の状態と結果を消す関数。 */
  readonly reset: () => void;
  /** 送信または送信後の処理を待っているか。 */
  readonly isPending: boolean;
  /** 送信または送信後の処理が error で終わったか。 */
  readonly isError: boolean;
  /** `send` が返した操作の結果。 */
  readonly data: Data | undefined;
};

/** server のデータを読み、取得の状態を返す。 */
export const useApiQuery = <Data>({
  key,
  load,
  staleTime,
  canReuse,
  onRefreshError = "fail",
}: QueryOptions<Data>): ApiQueryResult<Data> => {
  const query = useQuery<Data>({
    queryKey: key,
    queryFn: load ?? skipToken,
    ...(load === undefined || staleTime === undefined
      ? {}
      : {
          staleTime:
            canReuse === undefined
              ? staleTime
              : (stored) =>
                  stored.state.data !== undefined && canReuse(stored.state.data)
                    ? staleTime
                    : 0,
          gcTime: Infinity,
        }),
  });

  const isReusable =
    canReuse === undefined
      ? true
      : query.data !== undefined && canReuse(query.data);

  if (
    (query.isPending && query.errorUpdateCount === 0) ||
    (!isReusable && query.isSuccess && query.isFetching) // 読んだ値だけを購読する。取得中かは、使い回せないときだけ読む
  ) {
    return { _tag: "Loading" };
  }

  if (query.isPending || query.isError) {
    const retry: QueryRetry = {
      isRetrying: query.fetchStatus !== "idle",
      retry: () => {
        void query.refetch();
      },
    };

    if (query.isRefetchError && !isUnauthorized(query.error) && isReusable) {
      if (onRefreshError === "keepWithRetry") {
        return { _tag: "Loaded", data: query.data, refreshFailure: retry };
      }

      if (onRefreshError === "keep") {
        return { _tag: "Loaded", data: query.data };
      }
    }

    return { _tag: "Failed", ...retry };
  }

  return { _tag: "Loaded", data: query.data };
};

/** server に操作を送り、送信の状態と結果を返す。 */
export const useApiMutation = <Data, Input = void>({
  key,
  scope,
  send,
  onSuccess,
  onError,
}: MutationOptions<Input, Data>): MutationResult<Input, Data> => {
  const { mutate, reset, isPending, isError, data } = useMutation({
    ...(key && { mutationKey: key }),
    ...(scope === undefined ? {} : { scope: { id: scope } }),
    mutationFn: (input: Input) => send(input),
    onSuccess,
    onError: (error, input) => {
      if (!isUnauthorized(error)) {
        onError?.(input);
      }
    },
  });

  return { mutate, reset, isPending, isError, data };
};

const loadingMore = (query: Pick<Query, "state">): boolean =>
  query.state.fetchStatus !== "idle" &&
  query.state.fetchMeta?.fetchMore?.direction === "forward";

/** server のデータを取り直し、状態を消すための関数を返す。 */
export const useApiCache = (): ApiCache => {
  const client = useQueryClient();

  const update = async <Data>(
    key: readonly unknown[],
    apply: (data: Data) => Data,
  ): Promise<void> => {
    const match = { queryKey: key, exact: true };

    const cache = client.getQueryCache();
    const query = cache.find<Data>({ queryKey: key, exact: true });

    if (query === undefined) return;

    if (loadingMore(query)) {
      await Promise.allSettled([query.promise]);
    } else {
      await client.cancelQueries(match);
    }

    if (cache.get(query.queryHash) !== query) return;

    if (query.state.data !== undefined) {
      query.setState({ data: apply(query.state.data) });
    }

    if (query.state.data === undefined || query.state.isInvalidated) {
      void client.invalidateQueries({ ...match, refetchType: "active" });
    }
  };

  return {
    refresh: async (key, refetchType = "all") => {
      const matches = client.getQueryCache().findAll({ queryKey: key });
      await Promise.all(
        matches.map(async (query) => {
          if (loadingMore(query)) await Promise.allSettled([query.promise]);
          else {
            await client.cancelQueries({
              queryKey: query.queryKey,
              exact: true,
            });
          }
        }),
      );
      await client.invalidateQueries(
        { queryKey: key, refetchType },
        { cancelRefetch: false },
      );
    },
    replace: async (key, data) => {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData(key, data);
    },
    update,
    updatePages: async <Page>(key: PageKey, apply: PageUpdate<Page>) => {
      const matches = client
        .getQueryCache()
        .findAll(
          "prefix" in key
            ? { queryKey: key.prefix }
            : { queryKey: key, exact: true },
        );

      await Promise.all(
        matches.map((query) =>
          update<InfiniteData<Page>>(query.queryKey, (data) => ({
            ...data,
            pages: data.pages.map(apply),
          })),
        ),
      );
    },
    clear: () => {
      client.clear();
    },
  };
};
