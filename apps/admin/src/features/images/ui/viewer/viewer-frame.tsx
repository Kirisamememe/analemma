import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

const observeBar = (header: HTMLElement | null) => {
  if (header === null) return undefined;

  const root = header.ownerDocument.documentElement;

  const observer = new ResizeObserver(([entry]) => {
    const height = entry?.borderBoxSize[0]?.blockSize;

    if (height !== undefined) {
      root.style.setProperty("--top-bar-height", `${height}px`);
    }
  });

  observer.observe(header);

  return () => {
    observer.disconnect();
    root.style.removeProperty("--top-bar-height");
  };
};

/** 画像を見る画面の骨組みに渡す値。 */
type ViewerFrameProps = {
  /** 帯の左に置く、一覧へ戻るリンク。 */
  back: ReactNode;
  /** 帯の右に置く操作。 */
  actions?: ReactNode;
  /** 帯の下の中身。 */
  children: ReactNode;
};

/** 画像を見る画面の、暗い地と上の帯。 */
export const ViewerFrame = ({
  back,
  actions,
  children,
}: ViewerFrameProps): ReactNode => (
  <Stack className="min-h-dvh bg-canvas scheme-dark md:h-dvh" gap={0}>
    <header
      ref={observeBar}
      data-top-bar="always"
      className={merge(
        "sticky top-0 z-sticky short-viewport:static",
        "flex min-h-nav-bar shrink-0 flex-wrap items-center justify-between",
        "gap-x-3 gap-y-2 py-2",
        "separator-b bg-surface px-4",
      )}
    >
      {back}
      <div
        className={merge(
          "ml-auto flex max-w-full flex-wrap items-center justify-end",
          "gap-x-2 gap-y-4",
        )}
      >
        {actions}
      </div>
    </header>
    <Stack as="main" className="min-h-0 grow" gap={0}>
      {children}
    </Stack>
  </Stack>
);
