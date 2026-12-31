import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { useUncommittedInputStore } from "../use-uncommitted-input-store";

afterEach(cleanup);

test("確定前の入力があるかを、欄ごととフォーム全体で返す", () => {
  const { result } = renderHook(() => useUncommittedInputStore());
  const store = result.current;

  expect(store.hasAny()).toBe(false);

  let isDayPartial = true;

  store.register("day", { isUncommitted: () => isDayPartial });
  const removeCount = store.register("count", { isUncommitted: () => true });

  expect(store.has("day")).toBe(true);
  expect(store.has("slug")).toBe(false);

  isDayPartial = false;
  expect(store.has("day")).toBe(false);
  expect(store.hasAny()).toBe(true);

  removeCount();
  expect(store.hasAny()).toBe(false);
});

test("同じ欄を登録し直した後に前の登録を外しても、今の入力の状態を返す", () => {
  const { result } = renderHook(() => useUncommittedInputStore());
  const store = result.current;
  const removeOld = store.register("day", { isUncommitted: () => false });

  store.register("day", { isUncommitted: () => true });
  removeOld();
  expect(store.has("day")).toBe(true);
});

test("確定前の入力が現れたときと消えたときに、購読中だけ知らせる", () => {
  const { result } = renderHook(() => useUncommittedInputStore());
  const store = result.current;
  const listener = mock<() => void>();
  const stop = store.subscribe(listener);

  store.register("day", { isUncommitted: () => false })();
  expect(listener).not.toHaveBeenCalled();

  const remove = store.register("day", { isUncommitted: () => true });
  expect(listener).toHaveBeenCalledTimes(1);
  remove();
  expect(listener).toHaveBeenCalledTimes(2);

  stop();
  store.register("day", { isUncommitted: () => true });
  expect(listener).toHaveBeenCalledTimes(2);
});
