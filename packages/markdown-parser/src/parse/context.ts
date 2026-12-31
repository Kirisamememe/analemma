import type { Root } from "mdast";

import type { Definitions } from "../syntax/inline/references";

type Position = NonNullable<Root["position"]>;

/** 改行をそろえた本文と、元の本文での位置を求めるための情報。 */
type Manuscript = {
  /** 改行を LF にそろえた本文。 */
  readonly source: string;
  /** 構文木の範囲に対応する、元の本文での位置。 */
  readonly position: (from: number, to: number) => Position;
  /** 指定した位置を含む行の始まり。 */
  readonly lineStart: (offset: number) => number;
  /** 構文木の範囲の本文。 */
  readonly text: (from: number, to: number) => string;
};

/** 構文木を mdast に変換するための本文と定義。 */
export type ParseContext = Manuscript & {
  /** 本文にあるリンクと脚注の定義。 */
  readonly definitions: Definitions;
};

const lineIndex = (starts: readonly number[], offset: number): number => {
  let low = 0;
  let high = starts.length;

  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);

    if ((starts[middle] ?? 0) <= offset) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return low;
};

/** 本文を編集時と同じ改行で読み、構文木の位置を元の本文での位置へ対応付ける。 */
export const manuscriptOf = (original: string): Manuscript => {
  const starts = [0];
  const originalStarts = [0];
  let removed = 0;

  for (const newline of original.matchAll(/\r\n?|\n/gv)) {
    const end = newline.index + newline[0].length;
    removed += newline[0].length - 1;
    starts.push(end - removed);
    originalStarts.push(end);
  }

  const source = original.replaceAll(/\r\n?/gv, "\n");

  const point = (offset: number): Position["start"] => {
    const index = lineIndex(starts, offset);
    const column = offset - (starts[index] ?? 0) + 1;

    return {
      line: index + 1,
      column,
      offset: (originalStarts[index] ?? 0) + column - 1,
    };
  };

  return {
    source,
    text: (from, to) => source.slice(from, to),
    lineStart: (offset) => starts[lineIndex(starts, offset)] ?? 0,
    position: (from, to) => ({ start: point(from), end: point(to) }),
  };
};
