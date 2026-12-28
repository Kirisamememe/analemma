import { QueryClient } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useApiQuery } from "@/api/server-state/server-state";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

const KEY = ["admin", "passkeys", "list"] as const;

test("取得済みのデータを取り直して同じ内容が届いても、読む側を再レンダリングしない", async () => {
  const client = new QueryClient();
  let loads = 0;
  let renders = 0;
  let pending = Promise.resolve(["MacBook"]);

  const { result } = renderHook(
    () => {
      renders += 1;

      return useApiQuery({
        key: KEY,
        load: () => {
          loads += 1;

          return pending;
        },
      });
    },
    { wrapper: withQueryClient(client) },
  );

  await waitFor(() => {
    expect(result.current).toEqual({ _tag: "Loaded", data: ["MacBook"] });
  });

  const rendered = renders;
  const again = Promise.withResolvers<string[]>();

  pending = again.promise;

  const reloaded = client.refetchQueries({ queryKey: KEY });

  await waitFor(() => {
    expect(client.isFetching({ queryKey: KEY })).toBe(1);
  });
  await act(async () => {
    again.resolve(["MacBook"]);
    await reloaded;
  });

  expect(loads).toBe(2);
  expect(renders).toBe(rendered);
});

test("前のデータを残すと決めた取得では、キーが変わっても、新しいデータが届くまで前のデータを返す", async () => {
  const next = Promise.withResolvers<string>();
  const responses = { first: Promise.resolve("1"), second: next.promise };

  const { result, rerender } = renderHook(
    ({ id }: Record<"id", keyof typeof responses>) =>
      useApiQuery({
        key: [...KEY, id],
        load: () => responses[id],
        keepsPreviousData: true,
      }),
    {
      initialProps: { id: "first" },
      wrapper: withQueryClient(new QueryClient()),
    },
  );

  await waitFor(() => {
    expect(result.current).toEqual({ _tag: "Loaded", data: "1" });
  });
  rerender({ id: "second" });
  expect(result.current).toEqual({ _tag: "Loaded", data: "1" });

  next.resolve("2");
  await waitFor(() => {
    expect(result.current).toEqual({ _tag: "Loaded", data: "2" });
  });
});

type Props = {
  /** 取得してよいか。 */
  readonly enabled: boolean;
};

test("取得してよくなるまでは、取得せずに読み込み中を返す", async () => {
  const load = mock(() => Promise.resolve(["MacBook"]));

  const { result, rerender } = renderHook(
    ({ enabled }: Props) =>
      useApiQuery({
        key: ["admin", "passkeys", "list"],
        load: enabled ? load : undefined,
      }),
    {
      wrapper: withQueryClient(new QueryClient()),
      initialProps: { enabled: false },
    },
  );

  expect(result.current).toEqual({ _tag: "Loading" });
  expect(load).not.toHaveBeenCalled();

  rerender({ enabled: true });

  await waitFor(() => {
    expect(result.current).toEqual({ _tag: "Loaded", data: ["MacBook"] });
  });
  expect(load).toHaveBeenCalledTimes(1);
});
