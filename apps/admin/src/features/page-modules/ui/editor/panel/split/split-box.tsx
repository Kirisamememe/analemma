import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

/** 左に中身、右に操作を置く行の箱に渡す値。 */
type Props = {
  /** 並べる行。 */
  children: ReactNode;
};

/** 行を囲み、枠の線を中身の上に重ねる箱。 */
export const SplitBox = ({ children }: Props): ReactNode => (
  <div
    className={merge(
      "relative overflow-hidden rounded-control bg-surface",
      "after:pointer-events-none after:absolute after:inset-0 after:rounded-control after:border",
    )}
  >
    {children}
  </div>
);
