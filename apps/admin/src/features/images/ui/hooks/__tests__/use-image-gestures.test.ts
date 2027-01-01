import { act, renderHook } from "@testing-library/react";
import { describe, expect, mock, test } from "bun:test";

import { useImageGestures } from "../use-image-gestures";

const touch = {
  isPrimary: true,
  pointerType: "touch",
  target: document.createElement("img"),
  pointerId: 1,
  clientX: 100,
  clientY: 100,
  timeStamp: 100,
} as const;

describe("useImageGestures", () => {
  test("画像をタップするたびに矢印の表示を切り替え、リンクのタップはそのまま通す", () => {
    const { result } = renderHook(() => useImageGestures(() => undefined));

    const tap = (target: Element) => {
      act(() => {
        result.current.handlers.onPointerDown({ ...touch, target });
        result.current.handlers.onPointerUp({ ...touch, target });
      });
    };

    tap(touch.target);
    expect(result.current.controlsVisible).toBe(true);
    tap(document.createElement("a"));
    expect(result.current.controlsVisible).toBe(true);
    tap(touch.target);
    expect(result.current.controlsVisible).toBe(false);
  });

  test("待っている間に始めたスワイプと画像をまたいだスワイプでは、次の画像に移らない", () => {
    const onSwipe = mock((_: "next" | "previous"): void => undefined);

    const { result, rerender } = renderHook(
      ({ id, disabled }) =>
        useImageGestures(onSwipe, { imageId: id, disabled }),
      { initialProps: { id: "a", disabled: true } },
    );

    result.current.handlers.onPointerDown(touch);
    rerender({ id: "b", disabled: false });
    result.current.handlers.onPointerUp({ ...touch, clientX: 20 });
    result.current.handlers.onPointerDown(touch);
    rerender({ id: "c", disabled: false });
    result.current.handlers.onPointerUp({ ...touch, clientX: 20 });
    expect(onSwipe).not.toHaveBeenCalled();
  });

  test("タッチの左右スワイプだけを通知し、2本の指・縦スクロール・マウスの動きは通す", () => {
    const onSwipe = mock((_: "next" | "previous"): void => undefined);
    const { result } = renderHook(() => useImageGestures(onSwipe));

    const { onPointerUp, onPointerDown, onPointerCancel } =
      result.current.handlers;

    onPointerDown(touch);
    onPointerUp({ ...touch, clientX: 20 });
    onPointerDown(touch);
    onPointerUp({ ...touch, clientX: 180 });
    onPointerDown({ ...touch, pointerType: "mouse" });
    onPointerUp({ ...touch, clientX: 180 });
    onPointerDown(touch);
    onPointerDown({ ...touch, pointerId: 2, isPrimary: false });
    onPointerUp({ ...touch, clientX: 180 });
    onPointerDown(touch);
    onPointerUp({ ...touch, clientY: 180 });
    onPointerDown(touch);
    onPointerCancel();
    onPointerUp(touch);
    expect(result.current.controlsVisible).toBe(false);
    expect(onSwipe.mock.calls).toEqual([["next"], ["previous"]]);
  });
});
