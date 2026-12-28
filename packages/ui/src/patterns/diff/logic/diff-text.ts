import { diffArrays } from "diff";

import { type DiffPart, markChanges } from "./mark-changes";

type Line =
  | {
      /** 消した行か、足した行か、変わらない行か。 */
      readonly _tag: "Removed" | "Added" | "Same";
      /** 行の中身(空の行では空)。 */
      readonly parts: readonly DiffPart[];
    }
  | {
      /** 値が空だったか、変わらない行を省いた所か。 */
      readonly _tag: "RemovedEmpty" | "AddedEmpty" | "Skipped";
    };

/** 前後の違いを示す1行。 */
export type DiffLine = Line & {
  /** 並べた中での位置。 */
  readonly position: number;
};

/** 比べる前後の文字列。 */
export type TextPair = {
  /** 前の文字列。 */
  readonly before: string;
  /** 後の文字列。 */
  readonly after: string;
};

const MAX_LINE_EDITS = 2000;

const toLines = (text: string): string[] =>
  text === "" ? [] : text.split("\n");

const linesOf = (
  tag: "Removed" | "Added" | "Same",
  texts: readonly string[],
): Line[] =>
  texts.map((text) => ({
    _tag: tag,
    parts: text === "" ? [] : [{ text, isMarked: false, offset: 0 }],
  }));

const replacedLines = (
  removed: readonly string[],
  added: readonly string[],
): Line[] => {
  const pairs = removed
    .slice(0, added.length)
    .map((before, index) => markChanges({ before, after: added[index] ?? "" }));

  return [
    ...pairs.map(({ before }) => ({ _tag: "Removed", parts: before }) as const),
    ...linesOf("Removed", removed.slice(pairs.length)),
    ...pairs.map(({ after }) => ({ _tag: "Added", parts: after }) as const),
    ...linesOf("Added", added.slice(pairs.length)),
  ];
};

const foldSame = (lines: readonly Line[]): Line[] => {
  const isSame = lines.map(({ _tag }) => _tag === "Same");

  const isFar = isSame.map(
    (same, index) =>
      same && isSame[index - 1] !== false && isSame[index + 1] !== false,
  );

  return lines.flatMap((line, index): Line[] => {
    if (isFar[index] !== true) return [line];

    return isFar[index - 1] === true ? [] : [{ _tag: "Skipped" }];
  });
};

const compareLines = ({ before, after }: TextPair): readonly Line[] => {
  const left = toLines(before);
  const right = toLines(after);

  if (left.length === 0 || right.length === 0) {
    return [
      ...(left.length === 0
        ? [{ _tag: "RemovedEmpty" } as const]
        : linesOf("Removed", left)),
      ...(right.length === 0
        ? [{ _tag: "AddedEmpty" } as const]
        : linesOf("Added", right)),
    ];
  }

  const runs = diffArrays(left, right, { maxEditLength: MAX_LINE_EDITS });

  if (runs === undefined) {
    return [...linesOf("Removed", left), ...linesOf("Added", right)];
  }

  return foldSame(
    runs.flatMap((run, index) => {
      if (run.removed) {
        const next = runs[index + 1];

        return replacedLines(run.value, next?.added === true ? next.value : []);
      }

      if (run.added) {
        return runs[index - 1]?.removed === true
          ? []
          : linesOf("Added", run.value);
      }

      return linesOf("Same", run.value);
    }),
  );
};

/** 前後の文字列を行で比べ、変えた行とその前後1行だけを並べる。 */
export const diffText = (pair: TextPair): readonly DiffLine[] =>
  compareLines(pair).map((line, position) => Object.assign(line, { position }));
