import { act } from "@testing-library/react";

const WIDE_ENTRY: ResizeObserverEntry = {
  target: document.body,
  contentRect: new DOMRect(0, 0, 336, 1),
  borderBoxSize: [],
  contentBoxSize: [],
  devicePixelContentBoxSize: [],
};

/** 狭い画面で始めて、途中で広い画面に替えられる `ResizeObserver` を置く。 */
export const createResizableLayout = () => {
  const NativeResizeObserver = globalThis.ResizeObserver;
  const callbacks: ResizeObserverCallback[] = [];

  class RecordingObserver extends NativeResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      super(callback);
      callbacks.push(callback);
    }
  }

  Object.assign(globalThis, { ResizeObserver: RecordingObserver });

  return {
    /** 広い画面に替わったことを知らせる。 */
    widen: (): void => {
      act(() => {
        for (const callback of callbacks) {
          callback([WIDE_ENTRY], new NativeResizeObserver(() => {}));
        }
      });
    },
    /** 元の `ResizeObserver` に戻す。 */
    [Symbol.dispose]: (): void => {
      Object.assign(globalThis, { ResizeObserver: NativeResizeObserver });
    },
  };
};
