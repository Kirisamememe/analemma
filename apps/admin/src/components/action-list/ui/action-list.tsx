import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

type Props = {
  /** 一覧か、一覧とその先頭の操作を囲む箱か。 */
  as?: "div" | "ul";
  /** 枠付きのカードを並べる一覧か。 */
  card?: boolean;
  /** 並べる行。 */
  children: ReactNode;
};

/** 操作のある行を並べる一覧。 */
export const ActionList = ({
  as = "ul",
  card = false,
  children,
}: Props): ReactNode => (
  <VStack as={as} className={merge(!card && "@sm:gap-4")} gap={card ? 2 : 8}>
    {children}
  </VStack>
);
