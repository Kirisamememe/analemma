import type { ReactNode } from "react";

import { InsetFrame } from "@analemma/ui/layout";
import type { ClassName } from "@analemma/ui/merge";

/** 前後の違いの行を囲む箱に渡す値。 */
type Props = {
  /** 並べる行。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 前後の違いの行を並べて囲む箱。 */
export const DiffBox = ({ children, className }: Props): ReactNode => (
  <InsetFrame className={className}>{children}</InsetFrame>
);
