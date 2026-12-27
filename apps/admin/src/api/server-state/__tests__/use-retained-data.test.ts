import { QueryObserver } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useRetainedData } from "../use-retained-data";

import { createQueryClient } from "@/api/create-query-client";
import { withQueryClient } from "@/testing/hook-wrappers";

afterEach(cleanup);

const KEYS = [["images", "list"]];
const LIST = ["images", "list", "filtered"];

const nextTick = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, 0);
      }),
  );

test("画面を開いている間は、一覧の画面が無く、変更した後でもデータを捨てず、閉じたら捨てる", async () => {
  const client = createQueryClient({ onUnauthorized: () => undefined });
  client.setQueryDefaults(LIST, { gcTime: 60_000 });
  let loads = 0;

  const closeList = new QueryObserver(client, {
    queryKey: LIST,
    queryFn: () => {
      loads += 1;

      return Promise.resolve("一覧");
    },
  }).subscribe(() => undefined);

  await nextTick();

  const { unmount } = renderHook(
    () => {
      useRetainedData(KEYS);
    },
    { wrapper: withQueryClient(client) },
  );

  closeList();
  await client.invalidateQueries({ queryKey: LIST });
  await nextTick();
  expect(client.getQueryData<string>(LIST)).toBe("一覧");
  expect(loads).toBe(1);

  unmount();
  await nextTick();
  expect(client.getQueryData(LIST)).toBeUndefined();
});
