import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";

/** 箱の中の行に渡す値。 */
type Props = {
  /** 左の中身。 */
  children: ReactNode;
  /** 右の端の操作。 */
  action: ReactNode;
};

/** 左の中身と右の操作を並べ、前の行との間の線を中身の上に重ねる行。 */
export const SplitRow = ({ children, action }: Props): ReactNode => (
  <HStack
    align="stretch"
    className={[
      "group relative min-h-9",
      "not-first:after:pointer-events-none not-first:after:absolute not-first:after:inset-x-px not-first:after:top-0 not-first:after:border-t",
    ]}
    gap={0}
    wrap={false}
  >
    {children}
    {action}
  </HStack>
);
