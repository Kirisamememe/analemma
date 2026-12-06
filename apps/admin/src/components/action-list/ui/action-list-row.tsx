import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

type ActionListRowProps = {
  /** 枠のあるカードの中か。 */
  card?: boolean;
  /** 行自身をカードの枠で囲むか。 */
  framed?: boolean;
  /** 行に表示する情報と操作。 */
  children: ReactNode;
};

/** 一覧の1行に、情報とそれに対する操作を並べる。 */
export const ActionListRow = ({
  card = false,
  framed = false,
  children,
}: ActionListRowProps): ReactNode => (
  <Cluster
    className={merge(
      card ? "gap-x-3 gap-y-1" : "gap-x-4 gap-y-2 md:gap-y-4",
      framed && [
        "gap-x-3 gap-y-1 rounded-control",
        "bg-surface p-3 shadow-control edge-outer",
      ],
    )}
    gap={0}
    justify="between"
  >
    {children}
  </Cluster>
);
