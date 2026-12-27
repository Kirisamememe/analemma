import { Text } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import type { Span } from "../../../span";
import { lookRanges } from "../look-ranges";

/** 試す本文と、描いている行。 */
type Scene = {
  /** 本文の行。 */
  readonly lines: readonly string[];
  /** 画面の近くに描いている、最初と最後の行の番号。 */
  readonly viewport: readonly [number, number];
  /** 置き換えられた行の番号。 */
  readonly replaced?: number;
  /** 選択の始まりと終わりの、行の番号と、行の中の位置。 */
  readonly cursors: readonly (readonly [number, number])[];
};

const spanOf = (
  text: Text,
  [first, last]: readonly [number, number],
): Span => ({
  from: text.line(first).from,
  to: text.line(last).to,
});

const lineNumbers = (scene: Scene): (readonly [number, number])[] => {
  const text = Text.of(scene.lines);
  const [first, last] = scene.viewport;
  const { replaced } = scene;

  const visible =
    replaced === undefined
      ? [spanOf(text, scene.viewport)]
      : [
          spanOf(text, [first, replaced - 1]),
          spanOf(text, [replaced + 1, last]),
        ];

  return lookRanges({
    viewport: spanOf(text, scene.viewport),
    visible,
    cursors: scene.cursors.map(
      ([line, offset]) => text.line(line).from + offset,
    ),
    length: text.length,
    lineAt: (position) => {
      const line = text.lineAt(position);

      return { from: line.from, to: line.to };
    },
  }).map(({ from, to }) => [text.lineAt(from).number, text.lineAt(to).number]);
};

const NUMBERED = Array.from({ length: 10 }, (_, index) =>
  `${String(index + 1)}行目`.repeat(2),
);

describe("見た目を作る範囲", () => {
  test("カーソルが画面の近くにあれば、画面の近くに描いている範囲だけを返すこと", () => {
    expect(
      lineNumbers({ lines: NUMBERED, viewport: [1, 5], cursors: [[3, 1]] }),
    ).toEqual([[1, 5]]);
  });

  test("画面から離れたカーソルの行も返すこと", () => {
    expect(
      lineNumbers({ lines: NUMBERED, viewport: [1, 3], cursors: [[8, 0]] }),
    ).toEqual([
      [1, 3],
      [8, 8],
    ]);
  });

  test("選択の始まりと終わりが、画面から離れた同じ行にあれば、その行を1回だけ返すこと", () => {
    expect(
      lineNumbers({
        lines: NUMBERED,
        viewport: [1, 3],
        cursors: [
          [8, 0],
          [8, 4],
        ],
      }),
    ).toEqual([
      [1, 3],
      [8, 8],
    ]);
  });

  test("選択の始まりと終わりが、画面の上と下に離れていれば、両方の行を返すこと", () => {
    expect(
      lineNumbers({
        lines: NUMBERED,
        viewport: [4, 6],
        cursors: [
          [1, 0],
          [9, 2],
        ],
      }),
    ).toEqual([
      [1, 1],
      [4, 6],
      [9, 9],
    ]);
  });

  test("画面の近くとカーソルの行の間が、空行1行だけなら、その空行も返すこと", () => {
    expect(
      lineNumbers({
        lines: ["一", "二", "三", "", "五"],
        viewport: [1, 3],
        cursors: [[5, 0]],
      }),
    ).toEqual([[1, 5]]);
  });

  test("画面の近くとカーソルの行の間が、空行2行なら、空行を返さないこと", () => {
    expect(
      lineNumbers({
        lines: ["一", "二", "三", "", "", "六"],
        viewport: [1, 3],
        cursors: [[6, 0]],
      }),
    ).toEqual([
      [1, 3],
      [6, 6],
    ]);
  });

  test("本文の先頭と末尾の空行が、画面の近くに描いている範囲の隣にあれば、その空行も返すこと", () => {
    expect(
      lineNumbers({
        lines: ["", "二", "三", ""],
        viewport: [2, 3],
        cursors: [[2, 0]],
      }),
    ).toEqual([[1, 4]]);
  });

  test("画面の近くに描いている範囲のうち、置き換えられた行は返さないこと", () => {
    expect(
      lineNumbers({
        lines: NUMBERED,
        viewport: [1, 5],
        replaced: 3,
        cursors: [[1, 0]],
      }),
    ).toEqual([
      [1, 2],
      [4, 5],
    ]);
  });
});
