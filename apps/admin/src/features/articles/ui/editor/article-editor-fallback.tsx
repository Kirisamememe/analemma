import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";

/** 本文の場所に出す欄に渡す値。 */
type Props = {
  /** 読み込み中か、読み込めなかったことを伝える欄。 */
  children: ReactNode;
};

/** エディタを出すまで、本文の場所に、読み込み中か読み込めなかったことを出す。 */
export const ArticleEditorFallback = ({ children }: Props): ReactNode => (
  <VStack className="grow p-6" gap={4}>
    {children}
  </VStack>
);
