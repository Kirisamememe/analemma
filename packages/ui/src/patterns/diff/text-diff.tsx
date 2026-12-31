import type { ReactNode } from "react";

import { InsetFrame } from "@analemma/ui/layout";
import type { ClassName } from "@analemma/ui/merge";

import { DiffRow } from "./diff-row";
import { type DiffLine, diffText, type TextPair } from "./logic/diff-text";

const SKIPPED = "⋯";
const BLANK = "\u{A0}";

const KINDS = {
  Removed: "removed",
  RemovedEmpty: "removed",
  Added: "added",
  AddedEmpty: "added",
  Same: "none",
  Skipped: "none",
} as const;

/** 前後の文字列の差分に渡す値。 */
type Props = TextPair & {
  /** 値が空のときに出す文言。 */
  emptyLabel: string;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 前後の文字列の差分を、変えた行だけ並べ、違う文字に濃い色を敷いて見せる。 */
export const TextDiff = ({
  before,
  after,
  emptyLabel,
  className,
}: Props): ReactNode => {
  const draw = (line: DiffLine): ReactNode => {
    switch (line._tag) {
      case "RemovedEmpty":
      case "AddedEmpty":
        return <span className="diff-empty">{emptyLabel}</span>;
      case "Skipped":
        return <span className="text-fg-muted">{SKIPPED}</span>;
      case "Removed":
      case "Added":
      case "Same":
        return line.parts.length === 0
          ? BLANK
          : line.parts.map(({ text, isMarked, offset }) =>
              isMarked ? (
                <mark
                  className={
                    line._tag === "Removed"
                      ? "diff-removed-mark"
                      : "diff-added-mark"
                  }
                  key={offset}
                >
                  {text}
                </mark>
              ) : (
                text
              ),
            );
    }
  };

  return (
    <InsetFrame className={className}>
      {diffText({ before, after }).map((line) => (
        <DiffRow key={line.position} kind={KINDS[line._tag]}>
          {draw(line)}
        </DiffRow>
      ))}
    </InsetFrame>
  );
};
