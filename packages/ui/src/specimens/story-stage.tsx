import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

const stage = tv({
  base: [
    "relative flex max-w-full flex-col gap-4",
    "rounded-surface bg-surface p-4 edge-outer md:p-8",
  ],
  variants: {
    width: {
      fit: "items-center",
      fill: "w-story-stage items-stretch",
    },
  },
});

/** `StoryStage` に渡す値。 */
type StoryStageProps = {
  /** 枠の幅(中身に合わせるか、決めた幅に広げるか)。 */
  width: "fit" | "fill";
  /** 展示する部品。 */
  children: ReactNode;
};

/** story の部品を、面の上に置いて見せる展示用の枠。 */
export const StoryStage = ({ width, children }: StoryStageProps): ReactNode => (
  <div className={stage({ width })}>{children}</div>
);
