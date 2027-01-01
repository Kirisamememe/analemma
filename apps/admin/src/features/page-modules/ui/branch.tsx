import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";

import { branchLines } from "./logic/branch-lines";
import { nestGeometry } from "./nest-geometry";
import { NestLine } from "./nest-line";

type Props = {
  /** 線を引く親のまとまり。 */
  parent: "group" | "repeat";
  /** 枝をつなぐ先。 */
  target?: "field" | "heading" | "item" | "add" | undefined;
  /** 親の見出しのすぐ下の子か。 */
  isFirst?: boolean;
  /** 親の最後の子か。 */
  isLast?: boolean;
  /** 線の横に置く中身。 */
  children: ReactNode;
};

/** 子要素1つ分の範囲に引く縦線と、見出しや追加ボタンにつなぐ枝。 */
export const Branch = ({
  parent,
  target,
  isFirst = false,
  isLast = false,
  children,
}: Props): ReactNode => {
  const lines = branchLines({ parent, target, isFirst, isLast });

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
        <HStack
          align="stretch"
          className={["relative", nestGeometry.itemInset()]}
          gap={0}
          wrap={false}
        >
          {inner}
        </HStack>
      ) : (
        <div className="relative">{inner}</div>
      )}
    </div>
  );
};
