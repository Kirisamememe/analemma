import { describe, expect, test } from "bun:test";

import { drawingOf } from "../table-drawing";

const NO_NAMES = { links: new Set<string>(), footnotes: new Set<string>() };

const runsOfRow = (source: string, index: number): string[][] => {
  const drawing = drawingOf({ source, names: NO_NAMES });
  const row = drawing?.shape.rows[index];

  return (row === undefined ? [] : (drawing?.cells.get(row.from) ?? [])).map(
    (cell) => cell.map((run) => `${run.names.join("+")}:${run.text}`),
  );
};

const runsOfBody = (source: string): string[][] => runsOfRow(source, 0);

describe("セルの中身", () => {
  test("記号を除き、見た目の付いた文字と、付いていない文字に分けること", () => {
    expect(
      runsOfBody("| a | b |\n| - | - |\n| 前**太字**後 | `code` と *斜体* |"),
    ).toEqual([
      [":前", "mde-strong:太字", ":後"],
      ["mde-code:code", ": と ", "mde-emphasis:斜体"],
    ]);
  });

  test("入れ子の記法は、外と内の見た目を、両方付けること", () => {
    expect(runsOfBody("| a |\n| - |\n| ***両方*** |")).toEqual([
      ["mde-emphasis+mde-strong:両方"],
    ]);
  });

  test("リンクは、文字だけを残すこと", () => {
    expect(runsOfBody("| a |\n| - |\n| [文字](https://example.com) |")).toEqual(
      [["mde-link:文字"]],
    );
  });

  test("エスケープした `|` を、`|` として出すこと", () => {
    expect(runsOfBody("| a |\n| - |\n| x \\| y |")).toEqual([[":x | y"]]);
  });

  test("文字参照と escape を読み、行内のコードでは文字参照を保つこと", () => {
    expect(
      runsOfBody("| a | b |\n| - | - |\n| &amp; \\* | ` &amp; \\| x ` |"),
    ).toEqual([[":& *"], ["mde-code:&amp; | x"]]);
  });

  test("セルに書いた画像の原文と、定義のない参照の角括弧を保つこと", () => {
    expect(
      runsOfBody("| a | b |\n| - | - |\n| ![**図**](a.png) | [a] |"),
    ).toEqual([[":![**図**](a.png)"], [":[a]"]]);
  });

  test("行の多い表の、終わりの行のセルにも、見た目を付けること", () => {
    const rows = Array.from(
      { length: 120 },
      (_, index) => `| 項目${String(index)} | **強調** と \`code\` |`,
    );

    expect(
      runsOfRow(["| a | b |", "| - | - |", ...rows].join("\n"), 119),
    ).toEqual([[":項目119"], ["mde-strong:強調", ": と ", "mde-code:code"]]);
  });

  test("中身の無いセルは、何も出さないこと", () => {
    expect(runsOfBody("| a | b |\n| - | - |\n|  | x |")).toEqual([[], [":x"]]);
  });
});
