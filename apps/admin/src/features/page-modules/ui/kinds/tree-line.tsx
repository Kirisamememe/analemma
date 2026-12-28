import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

const treeLine = tv({
  base: "absolute block bg-surface",
  variants: {
    shape: {
      stem: "inset-s-2.75 top-7.5 bottom-0 border-s-2",
      through: "inset-y-0 -inset-s-5.25 border-s-2",
      elbowToGroup:
        "-inset-s-5.25 top-0 h-4.75 w-5.25 rounded-es-control border-s-2 border-b-2",
      elbowToField:
        "-inset-s-5.25 top-0 h-4.75 w-3.25 rounded-es-control border-s-2 border-b-2",
    },
  },
});

type Props = {
  /** 見出しの丸から下へ伸ばす線、子の横を通す線、子へ曲げてつなぐ枝。 */
  shape: "stem" | "through" | "elbowToGroup" | "elbowToField";
};

/** 種類のカードの、group と repeat の中へつなぐ線(重なった所が濃くならないよう、カードの地の色を敷く)。 */
export const TreeLine = ({ shape }: Props): ReactNode => (
  <span aria-hidden="true" className={treeLine({ shape })}>
    {shape === "elbowToField" && (
      <span className="absolute -inset-e-1.75 -bottom-1.25 size-2 rounded-full border-2 bg-surface" />
    )}
  </span>
);
