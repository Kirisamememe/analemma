import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

import { branchLines } from "./logic/branch-lines";
import { NEST_GEOMETRY } from "./nest-geometry";
import { NestLine } from "./nest-line";

const branch = tv({
  base: "relative",
  variants: { add: { true: ["flex", NEST_GEOMETRY.itemInset] } },
});

type BranchProps = {
  /** 線を引く親のまとまり。 */
  parent: "group" | "repeat";
  /** 枝をつなぐ先。 */
  target?: "field" | "heading" | "item" | "add" | undefined;
  /** 親の最後の子か。 */
  isLast?: boolean;
  /** 線の横に置く中身。 */
  children: ReactNode;
};

/** 中身の一区間を通る線と、見出しや追加ボタンへの枝。 */
export const Branch = ({
  parent,
  target,
  isLast = false,
  children,
}: BranchProps): ReactNode => {
  const lines = branchLines({ parent, target, isLast });

  return (
    <div>
      <NestLine shape={lines.gap} />
      <div className={branch({ add: target === "add" })}>
        {lines.beside.map((shape) => (
          <NestLine key={shape} shape={shape} />
        ))}
        {children}
      </div>
    </div>
  );
};
