import { describe, expect, test } from "bun:test";

import { type BodyPatch, bodyPatch, splitTable } from "../table-drawing";

const HEAD = "| 名前 | 値 |\n| --- | --- |";
const NAMES = { links: new Set<string>(), footnotes: new Set<string>() };

const patchOf = (
  previous: readonly string[],
  next: readonly string[],
): BodyPatch | undefined =>
  bodyPatch({ head: HEAD, previous, next, names: NAMES });

const outlineOf = (
  previous: readonly string[],
  next: readonly string[],
): unknown => {
  const patch = patchOf(previous, next);

  return patch === undefined
    ? undefined
    : {
        start: patch.start,
        removed: patch.removed,
        lines: patch.rows.map(({ line }) => line),
      };
};

const ROWS = ["| a | 1 |", "| b | 2 |", "| c | 3 |"];

describe("表の記法の分け方", () => {
  test("見出しと区切りの行と、中身の行に分けること", () => {
    expect(splitTable(`${HEAD}\n| a | 1 |\n| b | 2 |`)).toEqual({
      head: HEAD,
      body: ["| a | 1 |", "| b | 2 |"],
    });
  });

  test("中身の行が無い表では、中身を空にすること", () => {
    expect(splitTable(HEAD)).toEqual({ head: HEAD, body: [] });
  });
});

describe("描いた表の、中身の行の入れ替え", () => {
  test("変わっていなければ、何も入れ替えないこと", () => {
    expect(outlineOf(ROWS, ROWS)).toEqual({ start: 3, removed: 0, lines: [] });
  });

  test("途中の行が変わったら、その行だけを入れ替えること", () => {
    expect(outlineOf(ROWS, ["| a | 1 |", "| b | 9 |", "| c | 3 |"])).toEqual({
      start: 1,
      removed: 1,
      lines: ["| b | 9 |"],
    });
  });

  test("途中に行を足したら、足した行だけを入れること", () => {
    expect(
      outlineOf(ROWS, ["| a | 1 |", "| x | 0 |", "| b | 2 |", "| c | 3 |"]),
    ).toEqual({ start: 1, removed: 0, lines: ["| x | 0 |"] });
  });

  test("途中の行を消したら、その行だけを除くこと", () => {
    expect(outlineOf(ROWS, ["| a | 1 |", "| c | 3 |"])).toEqual({
      start: 1,
      removed: 1,
      lines: [],
    });
  });

  test("同じ行が続く所で行を消しても、残す行を、前と後ろで二重に数えないこと", () => {
    expect(outlineOf(["| a | 1 |", "| a | 1 |"], ["| a | 1 |"])).toEqual({
      start: 1,
      removed: 1,
      lines: [],
    });
  });

  test("行の多い表の初めに行を足しても、後ろの行を読み直さないこと", () => {
    const rows = Array.from(
      { length: 400 },
      (_, index) => `| ${String(index)} | x |`,
    );

    expect(patchOf(rows, ["| 新 | y |", ...rows])?.rows.length).toBe(1);
  });

  test("入れる行に、描く材料として、その行のセルを持たせること", () => {
    const [row] =
      patchOf(ROWS, ["| a | **太字** |", ...ROWS.slice(1)])?.rows ?? [];

    expect(
      row?.row.cells.map(({ from, to }) => row.drawing.source.slice(from, to)),
    ).toEqual(["a", "**太字**"]);
  });

  test("見出しと区切りの行が、表として読めなければ、入れ替えを作らないこと", () => {
    expect(
      bodyPatch({
        head: "表ではない",
        previous: [],
        next: ["| a | 1 |"],
        names: NAMES,
      }),
    ).toBeUndefined();
  });
});
