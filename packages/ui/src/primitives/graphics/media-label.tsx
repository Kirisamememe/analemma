import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const mediaLabel = tv({
  base: [
    "max-w-full truncate rounded-control bg-scrim/80 px-2 py-0.5 text-on-media",
    typography({ role: "caption" }),
  ],
});

/** 写真の上に重ねるラベルに渡す値。 */
type MediaLabelProps = {
  /** ラベルの文言。 */
  children: ReactNode;
};

/** 写真の上に重ねる、暗い面に白い文字のラベル。 */
export const MediaLabel = ({ children }: MediaLabelProps): ReactNode => (
  <span className={mediaLabel()}>{children}</span>
);
