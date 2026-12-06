import type { ReactNode, Ref } from "react";
import { Separator as AriaSeparator } from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";

type SeparatorProps = {
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** 区切り線の要素の参照。 */
  ref?: Ref<HTMLElement> | undefined;
};

/** 上下の領域を区切る横線。 */
export const Separator = ({ className, ref }: SeparatorProps): ReactNode => (
  <AriaSeparator className={merge("separator-t", className)} ref={ref} />
);
