import { QueryClient } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useApiCache, useApiQuery } from "@/api/server-state/server-state";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

describe("useApiQuery のキャッシュと再取得の方針", () => {
  test("onRefreshError の指定に応じて、更新失敗時に前のデータをそのまま残すか再試行付きで残す", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    let keepFetches = 0;

    const keep = renderHook(
      () => ({
        query: useApiQuery({
          key: ["admin", "keep"],
          onRefreshError: "keep",
          load: () => {
            keepFetches += 1;

            return keepFetches === 1
              ? Promise.resolve("v1")
              : Promise.reject(new Error("失敗"));
          },
        }),
        cache: useApiCache(),
      }),
      { wrapper: withQueryClient(client) },
    );

    await waitFor(() => {
      expect(keep.result.current.query).toEqual({ _tag: "Loaded", data: "v1" });
    });

    await act(async () => {
      await keep.result.current.cache.refresh(["admin", "keep"]);
    });

    expect(keep.result.current.query).toEqual({ _tag: "Loaded", data: "v1" });

    let retryFetches = 0;

    const keepWithRetry = renderHook(
      () => ({
        query: useApiQuery({
          key: ["admin", "keep-retry"],
          staleTime: 60_000,
          onRefreshError: "keepWithRetry",
          load: () => {
            retryFetches += 1;

            return retryFetches === 1
              ? Promise.resolve("v1")
              : Promise.reject(new Error("失敗"));
          },
        }),
        cache: useApiCache(),
      }),
      { wrapper: withQueryClient(client) },
    );

    await waitFor(() => {
      expect(keepWithRetry.result.current.query).toEqual({
        _tag: "Loaded",
        data: "v1",
      });
    });

    await act(async () => {
      await keepWithRetry.result.current.cache.refresh(["admin", "keep-retry"]);
    });

    await waitFor(() => {
      expect(keepWithRetry.result.current.query).toMatchObject({
        _tag: "Loaded",
        data: "v1",
        refreshFailure: { isRetrying: false },
      });
    });
  });

  test("canReuse が false のキャッシュは期限内でも取り直して Loading にし、失敗したら Failed を返す", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const first = renderHook(
      () =>
        useApiQuery({
          key: ["admin", "reusable"],
          staleTime: 60_000,
          canReuse: (value) => value === "ok",
          onRefreshError: "keepWithRetry",
          load: () => Promise.resolve("stale"),
        }),
      { wrapper: withQueryClient(client) },
    );

    await waitFor(() => {
      expect(first.result.current).toEqual({ _tag: "Loaded", data: "stale" });
    });
    first.unmount();

    const pending = Promise.withResolvers<string>();
    let loads = 0;

    const second = renderHook(
      () =>
        useApiQuery({
          key: ["admin", "reusable"],
          staleTime: 60_000,
          canReuse: (value) => value === "ok",
          onRefreshError: "keepWithRetry",
          load: () => {
            loads += 1;

            return pending.promise;
          },
        }),
      { wrapper: withQueryClient(client) },
    );

    expect(second.result.current).toEqual({ _tag: "Loading" });
    await waitFor(() => {
      expect(loads).toBe(1);
    });

    pending.reject(new Error("失敗"));

    await waitFor(() => {
      expect(second.result.current).toMatchObject({
        _tag: "Failed",
        isRetrying: false,
      });
    });
  });

  test("canReuse が true のキャッシュを取り直して同じ内容が届いても、読む側を再レンダリングしない", async () => {
    const client = new QueryClient();
    let renders = 0;
    let pending = Promise.resolve("ok");

    const { result } = renderHook(
      () => {
        renders += 1;

        return useApiQuery({
          key: ["admin", "reusable-same"],
          staleTime: 60_000,
          canReuse: (value) => value === "ok",
          load: () => pending,
        });
      },
      { wrapper: withQueryClient(client) },
    );

    await waitFor(() => {
      expect(result.current).toEqual({ _tag: "Loaded", data: "ok" });
    });

    const before = renders;
    const again = Promise.withResolvers<string>();

    pending = again.promise;

    const reloaded = client.refetchQueries({
      queryKey: ["admin", "reusable-same"],
    });

    await waitFor(() => {
      expect(client.isFetching({ queryKey: ["admin", "reusable-same"] })).toBe(
        1,
      );
    });
    await act(async () => {
      again.resolve("ok");
      await reloaded;
    });

    expect(renders).toBe(before);
  });
});
