import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

type Props = {
  /** 絞り込みの操作と、絞り込んだ結果の要約。 */
  filters: ReactNode;
  /** 並び順の操作。 */
  order: ReactNode;
};

/** 一覧の上で、絞り込みを左に、並び順を右に並べる行。 */
export const ListConditions = ({ filters, order }: Props): ReactNode => (
  <div className="@container/conditions flex min-h-8 items-center gap-2">
    <div
      className={merge(
        "-ms-3 flex min-h-8 min-w-0 flex-1 items-center gap-1",
        "@max-sm/conditions:gap-0.5",
      )}
    >
      {filters}
    </div>
    {order}
  </div>
);
