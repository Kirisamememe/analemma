import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";

import { branchLines } from "./logic/branch-lines";
import { nestGeometry } from "./nest-geometry";
import { NestLine } from "./nest-line";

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

  const inner = (
    <>
      {lines.beside.map((shape) => (
        <NestLine key={shape} shape={shape} />
      ))}
      {children}
    </>
  );

  return (
    <div>
      <NestLine shape={lines.gap} />
      {target === "add" ? (
        <Cluster
          align="stretch"
          className={["relative", nestGeometry.itemInset()]}
          gap={0}
          wrap={false}
        >
          {inner}
        </Cluster>
      ) : (
        <div className="relative">{inner}</div>
      )}
    </div>
  );
};
