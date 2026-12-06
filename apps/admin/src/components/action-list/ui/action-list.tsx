import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

type ActionListProps = {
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
}: ActionListProps): ReactNode => (
  <Stack as={as} className={merge(!card && "md:gap-4")} gap={card ? 2 : 8}>
    {children}
  </Stack>
);
