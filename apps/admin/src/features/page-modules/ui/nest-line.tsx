import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

import type { NestShape } from "./logic/branch-lines";
import { NEST_GEOMETRY } from "./nest-geometry";

const ELBOW = [
  "absolute top-0 rounded-es-control border-s-2 border-b-2",
  ...NEST_GEOMETRY.elbowWidth,
];

const fieldDot = tv({
  base: ["absolute rounded-full border-2 bg-surface", NEST_GEOMETRY.fieldDot],
});

const nestLine = tv({
  base: [...NEST_GEOMETRY.parentColumn],
  variants: {
    shape: {
      gapUnderGroup: [
        "relative block w-0 border-s-2",
        NEST_GEOMETRY.gapUnderGroup,
      ],
      gapUnderRepeat: [
        "relative block w-0 border-s-2",
        NEST_GEOMETRY.gapUnderRepeat,
      ],
      through: "absolute inset-y-0 border-s-2",
      lead: "relative grow self-start border-s-2",
      elbowToField: [
        "absolute top-0 rounded-es-control border-s-2 border-b-2",
        NEST_GEOMETRY.elbowToField,
      ],
      elbowToHeading: [...ELBOW, NEST_GEOMETRY.elbowToHeading],
      elbowToItem: [...ELBOW, NEST_GEOMETRY.elbowToItem],
      elbowToAdd: ["absolute top-0 h-1/2", NEST_GEOMETRY.elbowToAdd],
    },
  },
});

type NestLineProps = {
  /** 線の形。 */
  shape: NestShape;
};

/** 入れ子のまとまりの、親の列を通る線と、子へつなぐ枝。 */
export const NestLine = ({ shape }: NestLineProps): ReactNode => (
  <span aria-hidden="true" className={nestLine({ shape })}>
    {shape === "elbowToField" && <span className={fieldDot()} />}
    {shape === "elbowToAdd" && (
      <span className="absolute inset-x-0 top-0 -bottom-px rounded-es-control border-s-2 border-b-2" />
    )}
  </span>
);
