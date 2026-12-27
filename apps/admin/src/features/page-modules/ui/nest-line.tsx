import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

import type { NestShape } from "./logic/branch-lines";
import { nestGeometry, nestLineGeometry } from "./nest-geometry";

const elbowClassName =
  "absolute top-0 rounded-es-control border-s-2 border-b-2 bg-canvas";

const fieldDot = tv({
  base: "absolute rounded-full border-2 bg-canvas",
});

const nestLine = tv({
  variants: {
    shape: {
      gapUnderGroup: "relative block w-0 border-s-2 bg-canvas",
      gapUnderRepeat: "relative block w-0 border-s-2 bg-canvas",
      through: "absolute inset-y-0 border-s-2 bg-canvas",
      lead: "relative grow self-start border-s-2 bg-canvas",
      elbowToField: elbowClassName,
      elbowToHeading: elbowClassName,
      elbowToItem: elbowClassName,
      elbowToAdd: "absolute top-0 h-1/2",
    },
  },
});

type Props = {
  /** 線の形。 */
  shape: NestShape;
};

/** 入れ子のまとまりの、親の列を通る線と、子へつなぐ枝(重なった所が濃くならないよう、地の色を敷く)。 */
export const NestLine = ({ shape }: Props): ReactNode => (
  <span
    aria-hidden="true"
    className={nestLineGeometry({ shape, className: nestLine({ shape }) })}
  >
    {shape === "elbowToField" && (
      <span className={nestGeometry.fieldDot({ className: fieldDot() })} />
    )}
    {shape === "elbowToAdd" && (
      <span className="absolute inset-x-0 top-0 -bottom-px rounded-es-control border-s-2 border-b-2 bg-canvas" />
    )}
  </span>
);
