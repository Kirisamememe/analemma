import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { usePreviewFocus } from "../use-preview-focus";

afterEach(cleanup);

test("プレビューを付けると枠に focus を移し、外すと編集の画面へ1回だけ戻す", async () => {
  const focusEditing = mock(() => undefined);
  const preview = document.createElement("div");

  preview.tabIndex = -1;
  document.body.append(preview);

  const { result, rerender } = renderHook(() => usePreviewFocus(focusEditing));
  const attach = result.current;

  rerender();
  expect(result.current).toBe(attach);

  const detach = attach(preview);

  expect(document.activeElement).toBe(preview);
  expect(focusEditing).not.toHaveBeenCalled();

  await act(async () => {
    detach?.();
    await Promise.resolve();
  });
  expect(focusEditing).toHaveBeenCalledTimes(1);

  preview.remove();
});
