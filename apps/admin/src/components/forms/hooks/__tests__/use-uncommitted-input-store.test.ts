import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useUncommittedInputStore } from "../use-uncommitted-input-store";

afterEach(cleanup);

test("未確定の入力があるかを、欄ごととフォーム全体で答える", () => {
  const { result } = renderHook(() => useUncommittedInputStore());
  const store = result.current;

  expect(store.hasAny()).toBe(false);

  store.set("day", true);
  store.set("count", true);
  expect(store.has("day")).toBe(true);
  expect(store.has("slug")).toBe(false);

  store.set("day", false);
  expect(store.has("day")).toBe(false);
  expect(store.hasAny()).toBe(true);

  store.set("count", false);
  expect(store.hasAny()).toBe(false);
});
