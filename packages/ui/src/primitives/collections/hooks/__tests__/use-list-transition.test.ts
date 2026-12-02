import { renderHook } from "@testing-library/react";
import { expect, spyOn, test } from "bun:test";

import { useListTransition } from "@analemma/ui/primitives/collections/hooks/use-list-transition";

test("list-move の View Transition の中で更新を実行する", () => {
  using start = spyOn(document, "startViewTransition");
  const { result } = renderHook(() => useListTransition());
  let ran = false;

  result.current(() => {
    ran = true;
  });

  expect(ran).toBe(true);
  expect(start).toHaveBeenCalledTimes(1);
  expect(start.mock.calls[0]?.[0]).toMatchObject({ types: ["list-move"] });
});
