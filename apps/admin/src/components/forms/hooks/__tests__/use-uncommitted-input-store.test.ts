import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useUncommittedInputStore } from "../use-uncommitted-input-store";

afterEach(cleanup);

test("未確定入力の有無を欄ごとに追跡し、全体の有無が変わったときだけ購読先へ知らせる", () => {
  const { result } = renderHook(() => useUncommittedInputStore());
  const store = result.current;
  const listener = mock(() => undefined);
  const unsubscribe = store.subscribe(listener);

  expect(store.hasAny()).toBe(false);

  store.set("day", false);
  expect(listener).not.toHaveBeenCalled();

  store.set("day", true);
  expect(store.hasAny()).toBe(true);
  expect(listener).toHaveBeenCalledTimes(1);

  expect(store.has("day")).toBe(true);
  expect(store.has("count")).toBe(false);

  store.set("count", true);
  expect(store.hasAny()).toBe(true);
  expect(listener).toHaveBeenCalledTimes(1);

  store.set("day", false);
  expect(store.hasAny()).toBe(true);
  expect(listener).toHaveBeenCalledTimes(1);

  store.set("count", false);
  expect(store.hasAny()).toBe(false);
  expect(listener).toHaveBeenCalledTimes(2);

  unsubscribe();
  store.set("day", true);
  expect(listener).toHaveBeenCalledTimes(2);
});
