import type { ReactNode, Ref } from "react";

import { VStack } from "@analemma/ui/layout";

/** 編集の画面の並べ方に渡す値。 */
type Props = {
  /** 画面の見出し。 */
  heading: ReactNode;
  /** 情報の欄(画面の枠の上下の余白を打ち消して置くので、中身の側で 32px の余白を付ける)。 */
  panel: ReactNode;
  /** フォームの欄。 */
  children: ReactNode;
  /** 情報の欄の場所(狭い画面では表示されない)。 */
  panelRef?: Ref<HTMLDivElement> | undefined;
  /** 箱の要素。 */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** 見出しの下にフォームを置き、広い画面でだけ、右に情報の欄を残す並べ方。 */
export const EditorLayout = ({
  heading,
  panel,
  panelRef,
  children,
  ref,
}: Props): ReactNode => (
  <div
    className="grid grid-cols-1 @md:grid-cols-with-panel @md:justify-between @md:gap-x-12"
    ref={ref}
  >
    <VStack gap={8}>
      {heading}
      {children}
    </VStack>
    <div className="-my-8 hidden @md:block" ref={panelRef}>
      <VStack className="below-page-bar" gap={0}>
        {panel}
      </VStack>
    </div>
  </div>
);
