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
});
