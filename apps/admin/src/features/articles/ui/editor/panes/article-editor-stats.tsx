import type { ReactNode, Ref } from "react";

import { HStack, Overlay } from "@analemma/ui/layout";

/** 本文の右下に浮かべる並びに渡す値。 */
type Props = {
  /** エディタの下の端を覆う要素として、並びを置く要素を受け取る。 */
  coverRef: Ref<HTMLDivElement>;
  /** 本文の文字数や保存の状態。 */
  children: ReactNode;
};

/** 本文の領域の右下に、文字数や保存の状態を浮かべて並べる。 */
export const ArticleEditorStats = ({
  coverRef,
  children,
}: Props): ReactNode => (
  <Overlay placement="bottom" ref={coverRef}>
    <HStack className="px-4 pb-3 select-none" gap={2} justify="end">
      {children}
    </HStack>
  </Overlay>
);
