import {
  keepPreviousData,
  skipToken,
  type InfiniteData,
  type Query,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiCache, PageKey, PageUpdate } from "./api-cache";

import { isUnauthorized } from "@/api/api-errors";

type QueryOptions<Data> = {
  /** query のキー。 */
  readonly key: readonly unknown[];
  /** データを取得する関数。 */
  readonly load: (() => Promise<Data>) | undefined;
  /** 取り直しに失敗したときに、取得済みのデータを返すか。 */
  readonly keepsDataOnRefreshError?: boolean;
  /** 新しいキーのデータが届くまで、前のキーのデータを返すか。 */
  readonly keepsPreviousData?: boolean;
};

/** 取り直しに失敗しても前のデータを出す一覧であることを、query の既定の `meta` に示す名前。 */
export const LIST_META = "isList";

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
    };

type MutationOptions<Input, Data> = {
  /** 同じ対象への送信をほかの画面と共有するキー。 */
  readonly key?: readonly unknown[];
  /** 同じ対象の送信を順に実行する識別子。 */
  readonly scope?: string;
  /** 操作を送る関数。 */
  readonly send: (input: Input) => Promise<Data>;
  /** `send` の Promise が resolve した後に呼ぶ関数。 */
  readonly onSuccess?: (data: Data, input: Input) => void | Promise<void>;
  /** 送信か送信後の処理が、セッション切れ以外の理由で失敗したときに呼ぶ関数。 */
  readonly onError?: (input: Input) => void;
};

/** 送った部品が画面を離れるか、`key` が変わると呼ばない関数。 */
type SendCallbacks<Input, Data> = {
  /** 送信が成功した後に呼ぶ関数。 */
  readonly onSuccess?: (data: Data, input: Input) => void;
  /** 送信が、セッション切れ以外の理由で失敗したときに呼ぶ関数。 */
  readonly onError?: (input: Input) => void;
};

type MutationResult<Input, Data> = {
  /** 操作を送る関数。 */
  readonly mutate: (
    input: Input,
    callbacks?: SendCallbacks<Input, Data>,
  ) => void;
  /** 操作を送り、送信後の処理が終わるまで待つ関数(失敗しても reject しない)。 */
  readonly mutateAndWait: (input: Input) => Promise<void>;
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
  keepsDataOnRefreshError = false,
  keepsPreviousData = false,
}: QueryOptions<Data>): ApiQueryResult<Data> => {
  const client = useQueryClient();

  const query = useQuery<Data>({
    queryKey: key,
    queryFn: load ?? skipToken,
    ...(keepsPreviousData && { placeholderData: keepPreviousData }),
  });

  if (query.isPending && query.errorUpdateCount === 0) {
    return { _tag: "Loading" };
  }

  const keepsData = (): boolean =>
    keepsDataOnRefreshError ||
    client.getQueryDefaults(key).meta?.[LIST_META] === true;

  if (query.isRefetchError && !isUnauthorized(query.error) && keepsData()) {
    return { _tag: "Loaded", data: query.data };
  }

  if (query.isPending || query.isError) {
    return {
      _tag: "Failed",
      isRetrying: query.fetchStatus !== "idle",
      retry: () => {
        void query.refetch();
      },
    };
  }

  return { _tag: "Loaded", data: query.data };
};

const unlessUnauthorized =
  <Input>(report?: (input: Input) => void) =>
  (error: unknown, input: Input): void => {
    if (!isUnauthorized(error)) report?.(input);
  };

/** server に操作を送り、送信の状態と結果を返す。 */
export const useApiMutation = <Data, Input = void>({
  key,
  scope,
  send,
  onSuccess,
  onError,
}: MutationOptions<Input, Data>): MutationResult<Input, Data> => {
  const { mutate, mutateAsync, reset, isPending, isError, data } = useMutation({
    ...(key && { mutationKey: key }),
    ...(scope === undefined ? {} : { scope: { id: scope } }),
    mutationFn: (input: Input) => send(input),
    ...(onSuccess && { onSuccess }),
    onError: unlessUnauthorized(onError),
  });

  const mutateAndWait = async (input: Input): Promise<void> => {
    await Promise.allSettled([mutateAsync(input)]); // 失敗は onError が受け取る
  };

  return {
    mutate: (input, callbacks = {}) => {
      mutate(input, {
        ...callbacks,
        onError: unlessUnauthorized(callbacks.onError),
      });
    },
    mutateAndWait,
    reset,
    isPending,
    isError,
    data,
  };
};

const loadingMore = (query: Pick<Query, "state">): boolean =>
  query.state.fetchStatus !== "idle" &&
  query.state.fetchMeta?.fetchMore?.direction === "forward";

/** 取得済みのデータの取り直しと書き換え、キャッシュの破棄に使う関数を返す。 */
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
      await client.invalidateQueries({ queryKey: key, refetchType: "none" });

      if (refetchType === "all") {
        void client.refetchQueries(
          { queryKey: key, type: "inactive" },
          { cancelRefetch: false },
        );
      }

      await client.refetchQueries(
        { queryKey: key, type: "active" },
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
