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

/** 監視している要素の幅が変わったことを通知する。 */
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
  test("ref を付けた要素に大きさがある間だけ、表示されていると判定する", () => {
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

  test("ref を付けた時点で要素に大きさがあれば、ResizeObserver の通知を待たずに、表示されていると判定する", () => {
    Object.assign(globalThis, { ResizeObserver: FakeResizeObserver });

    const { result } = renderHook(() => useIsDisplayed());
    const probe = document.createElement("span");

    probe.getBoundingClientRect = () => new DOMRect(0, 0, 1, 1);
    act(() => {
      result.current.attach(probe);
    });

    expect(result.current.isDisplayed).toBe(true);
  });

  test("要素から外すと、監視をやめる", () => {
    Object.assign(globalThis, { ResizeObserver: FakeResizeObserver });

    const { result } = renderHook(() => useIsDisplayed());
    const detach = result.current.attach(document.createElement("span"));

    detach?.();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
