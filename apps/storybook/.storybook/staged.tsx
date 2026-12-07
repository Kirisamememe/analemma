import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

const stage = tv({
  base: [
    "relative flex max-w-full flex-col gap-4",
    "rounded-surface bg-surface p-4 edge-outer sm:p-8",
  ],
  variants: {
    width: {
      fit: "items-center",
      fill: "w-story-stage items-stretch",
    },
  },
});

/** `Staged` に渡す値。 */
type StagedProps = {
  /** 展示用の枠の幅(無ければ枠を付けない)。 */
  width: "fit" | "fill" | undefined;
  /** story の中身。 */
  children: ReactNode;
};

/** story を、展示用の枠に入れて見せる部品。 */
export const Staged = ({ width, children }: StagedProps): ReactNode =>
  width === undefined ? (
    children
  ) : (
    <div className={stage({ width })}>{children}</div>
  );
