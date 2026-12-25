import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";
import type { ReactNode } from "react";

import {
  UncommittedInputContext,
  type UncommittedInputStore,
} from "../uncommitted-input-context";
import { useUncommittedInputField } from "../use-uncommitted-input-field";
import { useUncommittedInputStore } from "../use-uncommitted-input-store";

afterEach(cleanup);

test("Provider が無ければ undefined を返し、あれば、欄の名前が同じなら変わらない ref で入力を登録する", () => {
  const withoutProvider = renderHook(() => useUncommittedInputField("day"));

  expect(withoutProvider.result.current).toBeUndefined();
  cleanup();

  const storeHook = renderHook(() => useUncommittedInputStore());
  const store: UncommittedInputStore = storeHook.result.current;

  const wrapper = ({ children }: Record<"children", ReactNode>) => (
    <UncommittedInputContext value={store}>{children}</UncommittedInputContext>
  );

  const { result, rerender } = renderHook(
    ({ name }: Record<"name", string>) => useUncommittedInputField(name),
    { initialProps: { name: "day" }, wrapper },
  );

  const first = result.current;

  expect(first).toBeDefined();
  rerender({ name: "day" });
  expect(result.current).toBe(first);

  const remove = first?.({ isUncommitted: () => true });

  expect(store.has("day")).toBe(true);

  remove?.();
  expect(store.hasAny()).toBe(false);
});
