import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

/** 本文の上に浮かべて小さな数値や状態を出す要素に渡す値。 */
type Props = {
  /** 包む要素。 */
  as?: "span" | "output";
  /** 浮かべて出す数値や状態。 */
  children: ReactNode;
};

/** 本文の上に浮かべて、小さな数値や状態を出す要素。 */
export const ArticleEditorStat = ({
  as: Element = "span",
  children,
}: Props): ReactNode => (
  <Element
    className={merge(
      "grid rounded-full px-3 py-1.5 empty:hidden",
      "surface-translucent shadow-overlay edge-outer",
    )}
  >
    {children}
  </Element>
);
