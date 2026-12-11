import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useSaveStatus } from "../use-save-status";

import { createSaveStatusStore } from "@/features/articles/saving/save-status";

afterEach(cleanup);

test("保存の状態が変わったら、新しい状態を返す", () => {
  const store = createSaveStatusStore({
    phase: "Idle",
    place: "server",
    lastSavedAt: null,
  });

  const { result } = renderHook(() => useSaveStatus(store));

  expect(result.current.phase).toBe("Idle");

  act(() => {
    store.set({ phase: "Saving", place: "server", lastSavedAt: null });
  });

  expect(result.current.phase).toBe("Saving");
});
