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

test("Provider が無ければ undefined を返し、あれば同じ欄名で安定した報告関数を返す", () => {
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

  first?.(true);
  expect(store.hasAny()).toBe(true);

  first?.(false);
  expect(store.hasAny()).toBe(false);
});
