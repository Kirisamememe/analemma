import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

type Props = {
  /** 行にする要素。 */
  as?: "div" | "li";
  /** 行自身をカードの枠で囲むか。 */
  framed?: boolean;
  /** 行に表示する情報と操作。 */
  children: ReactNode;
};

/** 一覧の1行に、情報とそれに対する操作を並べる。 */
export const ActionListRow = ({
  as = "div",
  framed = false,
  children,
}: Props): ReactNode => (
  <HStack
    as={as}
    className={merge(
      framed && ["rounded-control bg-surface p-3", "shadow-control edge-outer"],
    )}
    gapX={4}
    gapY={2}
    justify="between"
  >
    {children}
  </HStack>
);
