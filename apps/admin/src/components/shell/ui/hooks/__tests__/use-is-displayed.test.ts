import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, mock, test } from "bun:test";

import { useIsDisplayed } from "../use-is-displayed";

type Resized = ConstructorParameters<typeof ResizeObserver>[0];

const NativeResizeObserver = globalThis.ResizeObserver;
const disconnect = mock();
let resize: Resized = () => {};

class FakeResizeObserver {
  readonly observe = mock();

  readonly unobserve = mock();

  readonly disconnect = disconnect;

  constructor(callback: Resized) {
    resize = callback;
  }
}

/** 見ている要素の幅が変わったことを知らせる。 */
const resizeTo = (target: Element, width: number) => {
  const entry: ResizeObserverEntry = {
    target,
    contentRect: new DOMRect(0, 0, width, width),
    borderBoxSize: [],
    contentBoxSize: [],
    devicePixelContentBoxSize: [],
  };

  act(() => {
    resize([entry], new NativeResizeObserver(() => {}));
  });
};

afterEach(() => {
  globalThis.ResizeObserver = NativeResizeObserver;
  disconnect.mockClear();
});

describe("useIsDisplayed", () => {
  test("付けた要素が大きさを持つ間だけ、描かれていると読む", () => {
    Object.assign(globalThis, { ResizeObserver: FakeResizeObserver });

    const { result } = renderHook(() => useIsDisplayed());

    expect(result.current.isDisplayed).toBe(false);

    const probe = document.createElement("span");

    act(() => {
      result.current.attach(probe);
    });
    resizeTo(probe, 1);
    expect(result.current.isDisplayed).toBe(true);
    resizeTo(probe, 0);
    expect(result.current.isDisplayed).toBe(false);
  });

  test("付けた時点で大きさを持っていれば、知らせを待たずに、描かれていると読む", () => {
    Object.assign(globalThis, { ResizeObserver: FakeResizeObserver });

    const { result } = renderHook(() => useIsDisplayed());
    const probe = document.createElement("span");

    probe.getBoundingClientRect = () => new DOMRect(0, 0, 1, 1);
    act(() => {
      result.current.attach(probe);
    });

    expect(result.current.isDisplayed).toBe(true);
  });

  test("要素から外すと、見るのをやめる", () => {
    Object.assign(globalThis, { ResizeObserver: FakeResizeObserver });

    const { result } = renderHook(() => useIsDisplayed());
    const detach = result.current.attach(document.createElement("span"));

    detach?.();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
