import { type ComponentProps, type ReactNode, useRef, useState } from "react";

import { HStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

import { PageContainer } from "../page-container";
import { PageBarContext } from "./page-bar-context";

/** 上部のバーを持つ画面の枠に渡す値。 */
type Props = {
  /** 上部のバーと中身の幅。 */
  width: ComponentProps<typeof PageContainer>["width"];
  /** 上部のバーの左に置く、前の画面へ戻るリンク。 */
  back: ReactNode;
  /** 上部のバーの下の中身。 */
  children: ReactNode;
};

/** スクロールしても残るバーを上部に置き、バーの中身の左右を下の中身とそろえる画面の枠。 */
export const PageWithBar = ({ width, back, children }: Props): ReactNode => {
  const bar = useRef<HTMLDivElement>(null);
  const [titleSlot, setTitleSlot] = useState<HTMLElement | null>(null);
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null);
  const [isHeadingPast, setIsHeadingPast] = useState(false);

  return (
    <PageBarContext
      value={{
        bar,
        titleSlot,
        actionsSlot,
        isHeadingPast,
        setTitleSlot,
        setIsHeadingPast,
      }}
    >
      <div
        data-page-bar=""
        className={merge(
          "sticky top-14 z-sticky sm:top-0", // 狭い画面では、ヘッダーのすぐ下に残す
          "h-12 page-enter-animation edge-b canvas-translucent px-2 sm:px-4",
        )}
        ref={bar}
      >
        <PageContainer className="h-full" width={width}>
          <HStack className="h-full" gap={4} justify="between" wrap={false}>
            {back}
            <div className="shrink-0" ref={setActionsSlot} />
          </HStack>
        </PageContainer>
      </div>
      <div className="px-2 py-8 sm:px-4">
        <PageContainer width={width}>{children}</PageContainer>
      </div>
    </PageBarContext>
  );
};
