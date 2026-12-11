import type { ReactNode, Ref } from "react";
import { Separator as AriaSeparator } from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";

type Props = {
  /** 線の向き(縦の線の長さは、置く場所が className で決める)。 */
  orientation?: "horizontal" | "vertical";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 区切り線の要素の参照。 */
  ref?: Ref<HTMLElement> | undefined;
};

/** 上下か左右の領域を区切る線。 */
export const Separator = ({
  orientation = "horizontal",
  className,
  ref,
}: Props): ReactNode => (
  <AriaSeparator
    className={merge(
      orientation === "vertical" ? "separator-s" : "separator-t",
      className,
    )}
    orientation={orientation}
    ref={ref}
  />
);
