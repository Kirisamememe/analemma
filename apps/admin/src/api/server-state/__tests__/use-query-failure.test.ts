import { ORPCError } from "@orpc/client";
import { QueryObserver } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useQueryFailure } from "../use-query-failure";

import { createQueryClient } from "@/api/create-query-client";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

const KEYS = [["articles"], ["tags"]];

const open = async (failure: Error) => {
  const client = createQueryClient({ onUnauthorized: () => undefined });
  client.setDefaultOptions({ queries: { retry: false } });

  let isOffline = false;
  let reply = Promise.resolve("内容");
  const loads: unknown[] = [];

  const load = ({ queryKey }: Record<"queryKey", readonly unknown[]>) => {
    loads.push(queryKey[0]);

    return isOffline ? Promise.reject(failure) : reply;
  };

  for (const queryKey of [["articles"], ["tags"], ["images"]]) {
    new QueryObserver(client, { queryKey, queryFn: load }).subscribe(
      () => undefined,
    );
  }

  const { result } = renderHook(
    () => useQueryFailure({ keys: KEYS, scope: "refresh" }),
    {
      wrapper: withQueryClient(client),
    },
  );

  await waitFor(() => {
    expect(client.isFetching()).toBe(0);
  });

  return {
    result,
    loads,
    refetch: (queryKey?: string[]) =>
      act(async () => {
        await client.refetchQueries(queryKey && { queryKey });
      }),
    setOffline: (value: boolean) => {
      isOffline = value;
    },
    holdReply: () => {
      const held = Promise.withResolvers<string>();
      reply = held.promise;

      return held;
    },
  };
};

test("指定した取得を取り直せなかったときだけ知らせ、やり直すと失敗した取得だけを取り直す", async () => {
  const { result, loads, refetch, setOffline, holdReply } = await open(
    new Error("失敗"),
  );

  expect(result.current).toBeUndefined();

  setOffline(true);
  await refetch(["images"]);
  expect(result.current).toBeUndefined();
  await refetch(["articles"]);
  await waitFor(() => {
    expect(result.current?.isRetrying).toBe(false);
  });

  setOffline(false);

  const held = holdReply();

  loads.length = 0;
  act(() => {
    result.current?.retry();
  });
  await waitFor(() => {
    expect(result.current?.isRetrying).toBe(true);
  });
  held.resolve("新しい内容");
  await waitFor(() => {
    expect(result.current).toBeUndefined();
  });
  expect(loads).toEqual(["articles"]);
});

test("セッションが切れた失敗は知らせない", async () => {
  const { result, refetch, setOffline } = await open(
    new ORPCError("UNAUTHORIZED"),
  );

  setOffline(true);
  await refetch();
  expect(result.current).toBeUndefined();
});

test("最初の取得の失敗は、すべての失敗を調べるときだけ知らせ、取り直しの失敗とまとめてやり直す", async () => {
  const client = createQueryClient({ onUnauthorized: () => undefined });
  client.setDefaultOptions({ queries: { retry: false } });
  client.setQueryDefaults(["tags"], { initialData: "前の内容" });

  let isOffline = true;
  const loads: unknown[] = [];

  const load = ({ queryKey }: Record<"queryKey", readonly unknown[]>) => {
    loads.push(queryKey[0]);

    return isOffline
      ? Promise.reject(new Error("失敗"))
      : Promise.resolve("内容");
  };

  for (const queryKey of KEYS) {
    new QueryObserver(client, { queryKey, queryFn: load }).subscribe(
      () => undefined,
    );
  }

  const { result } = renderHook(
    () => ({
      refresh: useQueryFailure({ keys: [["articles"]], scope: "refresh" }),
      all: useQueryFailure({ keys: KEYS, scope: "all" }),
    }),
    { wrapper: withQueryClient(client) },
  );

  await waitFor(() => {
    expect(result.current.all?.isRetrying).toBe(false);
  });
  expect(result.current.refresh).toBeUndefined();

  isOffline = false;
  loads.length = 0;
  act(() => {
    result.current.all?.retry();
  });
  await waitFor(() => {
    expect(result.current.all).toBeUndefined();
  });
  expect(loads).toEqual(["articles", "tags"]);
});
