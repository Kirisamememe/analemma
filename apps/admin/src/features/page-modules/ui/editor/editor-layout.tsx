import type { ReactNode, Ref } from "react";

import { VStack } from "@analemma/ui/layout";

/** 編集の画面の並べ方に渡す値。 */
type Props = {
  /** 画面の見出し。 */
  heading: ReactNode;
  /** 情報の欄。 */
  panel: ReactNode;
  /** フォームの欄。 */
  children: ReactNode;
  /** 箱の要素。 */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** 見出し・情報の欄・フォームを縦に並べ、広い画面では情報の欄を右に残す並べ方。 */
export const EditorLayout = ({
  heading,
  panel,
  children,
  ref,
}: Props): ReactNode => (
  <div className="grid gap-6 @md:grid-cols-3 @md:gap-x-12" ref={ref}>
    <div className="@md:col-span-2">{heading}</div>
    <div className="@md:col-start-3 @md:row-span-2 @md:row-start-1">
      <VStack
        className="@md:sticky @md:top-8 @md:-mt-12 @md:max-h-dvh @md:py-12"
        gap={0} // 上の余白で帯を避け、下の余白で画面の下の端に収める
      >
        {panel}
      </VStack>
    </div>
    <div className="pt-2 @md:col-span-2">{children}</div>
  </div>
);
