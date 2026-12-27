import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

/** 前後の違いの行を囲む箱に渡す値。 */
type Props = {
  /** 並べる行。 */
  children: ReactNode;
};

/** 前後の違いの行を並べ、枠の線を面の上に重ねる箱。 */
export const DiffBox = ({ children }: Props): ReactNode => (
  <div
    className={merge(
      "relative overflow-hidden rounded-control",
      "after:pointer-events-none after:absolute after:inset-0 after:rounded-control after:border",
    )}
  >
    {children}
  </div>
);
