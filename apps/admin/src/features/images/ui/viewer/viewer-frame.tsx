import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";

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

/** 画像ビューアのレイアウトに渡す値。 */
type Props = {
  /** 上部のバーの左に置く、一覧へ戻るリンク。 */
  back: ReactNode;
  /** 上部のバーの右に置く操作。 */
  actions?: ReactNode;
  /** 上部のバーの下の中身。 */
  children: ReactNode;
};

/** 画像ビューアの、暗い背景と上部のバー。 */
export const ViewerFrame = ({ back, actions, children }: Props): ReactNode => (
  <VStack className="min-h-dvh bg-canvas scheme-dark sm:h-dvh" gap={0}>
    <header
      ref={observeBar}
      data-top-bar="always"
      className="sticky top-0 z-sticky shrink-0 bg-surface edge-outer short-viewport:static"
    >
      <HStack
        className="min-h-14 gap-x-3 gap-y-2 px-4 py-2"
        gap={0}
        justify="between"
      >
        {back}
        <HStack
          className="ml-auto max-w-full gap-x-2 gap-y-4"
          gap={0}
          justify="end"
        >
          {actions}
        </HStack>
      </HStack>
    </header>
    <VStack as="main" className="min-h-0 grow" gap={0}>
      {children}
    </VStack>
  </VStack>
);
