import type { ReactNode } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";
import { Badge } from "@analemma/ui/primitives/badge";

/** 値を変えたことを示すラベルに渡す値。 */
type Props = {
  /** ラベルの文言。 */
  children: string;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 保存した値から変えたことを示すラベル。 */
export const ChangedBadge = ({ children, className }: Props): ReactNode => (
  <span
    aria-hidden="true"
    className={merge("flex shrink-0", className)}
    data-changed=""
  >
    <Badge tone="success" variant="soft">
      {children}
    </Badge>
  </span>
);
