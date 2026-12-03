import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

const listConditions = tv({
  slots: {
    root: "@container/conditions flex min-h-8 items-center gap-2 @max-xs:gap-1",
    filter: [
      "@container/status flex min-h-8 min-w-0 flex-1 items-center gap-1",
      "@max-sm/conditions:gap-0.5",
    ],
  },
});

const { root, filter } = listConditions();

type Props = {
  /** 絞り込みの操作と、絞り込んだ結果の要約。 */
  filters: ReactNode;
  /** 並び順の操作。 */
  order: ReactNode;
};

/** 一覧の上で、絞り込みを左に、並び順を右に並べる行。 */
export const ListConditions = ({ filters, order }: Props): ReactNode => (
  <div className={root()}>
    <div className={filter()}>{filters}</div>
    {order}
  </div>
);
