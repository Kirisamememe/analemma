import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { usePreviewFocus } from "../use-preview-focus";

afterEach(cleanup);

test("プレビューを付けると枠に focus を移し、外すと編集の画面へ1回だけ戻す", async () => {
  const focusEditing = mock(() => undefined);
  const preview = document.createElement("div");

  preview.tabIndex = -1;
  document.body.append(preview);

  const { result, rerender } = renderHook(() => usePreviewFocus(focusEditing));
  const attach = result.current.previewRef;

  rerender();
  expect(result.current.previewRef).toBe(attach);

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

/** 誤りの付いた入力欄と、その隣の目印。 */
const createInfo = () => {
  const panel = document.createElement("div");
  const anchor = document.createElement("span");
  const field = document.createElement("div");
  const input = document.createElement("input");

  field.dataset["invalid"] = "true";
  field.append(input);
  panel.append(anchor, field);
  document.body.append(panel);

  return { panel, anchor, input };
};

test.each(["広い幅", "狭い幅"])(
  "直しに戻るときは、本文ではなく、誤りの欄に focus を移す(%s)",
  async (width) => {
    const focusEditing = mock(() => undefined);
    const preview = document.createElement("div");
    const { panel, anchor, input } = createInfo();
    const { result } = renderHook(() => usePreviewFocus(focusEditing));
    const { previewRef, infoRef, fixNext } = result.current;
    const isWide = width === "広い幅";

    if (isWide) infoRef(anchor);

    const detach = previewRef(preview);

    fixNext();
    detach?.();
    await Promise.resolve();

    if (!isWide) infoRef(anchor); // シートは、プレビューを閉じてから付く

    await waitFor(() => {
      expect(document.activeElement === input).toBe(true);
    });
    expect(focusEditing).not.toHaveBeenCalled();

    panel.remove();
  },
);
