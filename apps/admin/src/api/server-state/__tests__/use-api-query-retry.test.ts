import { ORPCError } from "@orpc/client";
import { QueryClient, focusManager } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, mock, test } from "bun:test";

import { createQueryClient } from "@/api/create-query-client";
import { LIST_META, useApiQuery } from "@/api/server-state/server-state";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

const KEY = ["admin", "passkeys", "list"] as const;
const LIST_KEY = ["admin", "articles", "list"] as const;

const failRefresh = async (
  error: Error,
  {
    isList,
    ...options
  }: Readonly<Record<"isList" | "keepsDataOnRefreshError", boolean>>,
) => {
  const client = createQueryClient({ onUnauthorized: () => undefined });
  client.setDefaultOptions({ queries: { retry: false } });

  if (isList) {
    client.setQueryDefaults(LIST_KEY, { meta: { [LIST_META]: true } });
  }

  const load = mock<() => Promise<string>>().mockResolvedValue("前の内容");

  const { result } = renderHook(
    () =>
      useApiQuery({
        key: LIST_KEY,
        load,
        ...options,
      }),
    { wrapper: withQueryClient(client) },
  );

  await waitFor(() => {
    expect(result.current).toEqual({ _tag: "Loaded", data: "前の内容" });
  });
  load.mockRejectedValueOnce(error);
  await act(async () => {
    await client.refetchQueries({ queryKey: LIST_KEY });
  });
  expect(client.getQueryState(LIST_KEY)?.status).toBe("error");

  return result.current;
};

describe("useApiQuery の取り直し", () => {
  test("失敗した後に取り直す間は、失敗のまま取り直していることを返し、取れたらデータを返す", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const retried = Promise.withResolvers<string[]>();
    let fetches = 0;

    const { result } = renderHook(
      () =>
        useApiQuery({
          key: KEY,
          load: () => {
            fetches += 1;

            return fetches === 1
              ? Promise.reject(new Error("取得できない"))
              : retried.promise;
          },
        }),
      { wrapper: withQueryClient(client) },
    );

    await waitFor(() => {
      expect(result.current).toMatchObject({ _tag: "Failed" });
    });

    act(() => {
      if (result.current._tag === "Failed") result.current.retry();
    });

    await waitFor(() => {
      expect(result.current).toMatchObject({
        _tag: "Failed",
        isRetrying: true,
      });
    });

    retried.resolve(["MacBook"]);

    await waitFor(() => {
      expect(result.current).toEqual({ _tag: "Loaded", data: ["MacBook"] });
    });
    expect(fetches).toBe(2);
  });

  test("取り直しも失敗したら、取り直していない失敗に戻る", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const retried = Promise.withResolvers<string[]>();
    let fetches = 0;

    const { result } = renderHook(
      () =>
        useApiQuery({
          key: KEY,
          load: () => {
            fetches += 1;

            return fetches === 1
              ? Promise.reject(new Error("取得できない"))
              : retried.promise;
          },
        }),
      { wrapper: withQueryClient(client) },
    );

    await waitFor(() => {
      expect(result.current).toMatchObject({ _tag: "Failed" });
    });

    act(() => {
      if (result.current._tag === "Failed") result.current.retry();
    });

    await waitFor(() => {
      expect(result.current).toMatchObject({
        _tag: "Failed",
        isRetrying: true,
      });
    });

    retried.reject(new Error("取り直しても取得できない"));

    await waitFor(() => {
      expect(result.current).toMatchObject({
        _tag: "Failed",
        isRetrying: false,
      });
    });
    expect(fetches).toBe(2);
  });

  test("取り直しが、画面が隠れて次の試行を待つ間も、取り直していることを返す", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: 1, retryDelay: 0 } },
    });

    const retried = Promise.withResolvers<string[]>();
    let fetches = 0;

    const { result } = renderHook(
      () =>
        useApiQuery({
          key: KEY,
          load: () => {
            fetches += 1;

            return fetches <= 3
              ? Promise.reject(new Error("取得できない"))
              : retried.promise;
          },
        }),
      { wrapper: withQueryClient(client) },
    );

    try {
      await waitFor(() => {
        expect(result.current).toMatchObject({
          _tag: "Failed",
          isRetrying: false,
        });
      });

      focusManager.setFocused(false);
      act(() => {
        if (result.current._tag === "Failed") result.current.retry();
      });

      await waitFor(() => {
        expect(fetches).toBe(3);
      });
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 20);
      });

      expect(result.current).toMatchObject({
        _tag: "Failed",
        isRetrying: true,
      });

      focusManager.setFocused(true);
      retried.resolve(["MacBook"]);

      await waitFor(() => {
        expect(result.current).toEqual({ _tag: "Loaded", data: ["MacBook"] });
      });
    } finally {
      focusManager.setFocused(undefined);
    }
  });
});

describe("取り直しに失敗したときの、取得済みの内容", () => {
  test.each([
    { isList: true, keepsDataOnRefreshError: false },
    { isList: false, keepsDataOnRefreshError: true },
  ])(
    "一覧か、残すと決めた取得では、取り直しに失敗しても前の内容を返す(%o)",
    async (options) => {
      expect(await failRefresh(new Error("失敗"), options)).toEqual({
        _tag: "Loaded",
        data: "前の内容",
      });
    },
  );

  test("ほかの取得では、取り直しに失敗したら失敗を返す", async () => {
    expect(
      await failRefresh(new Error("失敗"), {
        isList: false,
        keepsDataOnRefreshError: false,
      }),
    ).toMatchObject({ _tag: "Failed", isRetrying: false });
  });

  test("セッションが切れていたら、一覧でも前の内容を返さない", async () => {
    expect(
      await failRefresh(new ORPCError("UNAUTHORIZED"), {
        isList: true,
        keepsDataOnRefreshError: false,
      }),
    ).toMatchObject({ _tag: "Failed" });
  });
});
