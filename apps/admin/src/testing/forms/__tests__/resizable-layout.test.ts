import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useIsDisplayed } from "@/components/shell/ui/hooks/use-is-displayed";
import { createResizableLayout } from "@/testing/forms/resizable-layout";

afterEach(cleanup);

test("狭い画面で始め、途中で広い画面に替えられ、終えると元の ResizeObserver に戻す", () => {
  const NativeResizeObserver = globalThis.ResizeObserver;

  {
    using layout = createResizableLayout();
    const { result } = renderHook(() => useIsDisplayed());

    result.current.attach(document.body);
    expect(result.current.isDisplayed).toBe(false);

    layout.widen();
    expect(result.current.isDisplayed).toBe(true);
  }

  expect(globalThis.ResizeObserver).toBe(NativeResizeObserver);
});
