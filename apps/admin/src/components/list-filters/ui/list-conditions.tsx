import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";

type Props = {
  /** 絞り込みの操作と、絞り込んだ結果の要約。 */
  filters: ReactNode;
  /** 並び順の操作。 */
  order: ReactNode;
};

/** 一覧の上で、絞り込みを左に、並び順を右に並べる行。 */
export const ListConditions = ({ filters, order }: Props): ReactNode => (
  <HStack className="@container/conditions min-h-8" gap={2} wrap={false}>
    <HStack
      className={["-ms-3 min-h-8 flex-1", "@max-sm/conditions:gap-0.5"]}
      gap={1}
      wrap={false}
    >
      {filters}
    </HStack>
    {order}
  </HStack>
);
