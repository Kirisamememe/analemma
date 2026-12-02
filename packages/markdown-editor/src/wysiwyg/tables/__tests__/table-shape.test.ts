import { describe, expect, test } from "bun:test";

import { readTable, type TableRow } from "../table-shape";

const textsOf = (source: string, row: TableRow | undefined): string[] =>
  (row?.cells ?? []).map(({ from, to }) => source.slice(from, to));

describe("表の形", () => {
  test("見出しの行と、中身の行の、セルの中身を読むこと", () => {
    const source =
      "| 名前 | 値 |\n| --- | --- |\n| **a** | `b\\|c` |\n| d | e |";

    const table = readTable(source);

    expect(table?.lines).toBe(4);
    expect(textsOf(source, table?.header)).toEqual(["名前", "値"]);
    expect(table?.rows.map((row) => textsOf(source, row))).toEqual([
      ["**a**", "`b\\|c`"],
      ["d", "e"],
    ]);
  });

  test("両端の `|` を書いていない表も、同じに読むこと", () => {
    const source = "a | b\n--- | ---\n1 | 2";
    const table = readTable(source);

    expect(textsOf(source, table?.header)).toEqual(["a", "b"]);
    expect(table?.rows.map((row) => textsOf(source, row))).toEqual([
      ["1", "2"],
    ]);
  });

  test("区切りの行から、列の寄せ方を読むこと", () => {
    expect(
      readTable("| a | b | c | d |\n| :-- | :-: | --: | --- |")?.aligns,
    ).toEqual(["left", "center", "right", "none"]);
  });

  test("セルの足りない行は、空のセルで埋め、多い行は、列の数で切ること", () => {
    const source = "| a | b |\n| - | - |\n| 1 |\n| 2 | 3 | 4 |";
    const table = readTable(source);

    expect(table?.rows.map((row) => textsOf(source, row))).toEqual([
      ["1", ""],
      ["2", "3"],
    ]);
  });

  test("中身の無いセルの範囲を、`|` の後ろの空白の後に置くこと", () => {
    const table = readTable("|  | x |\n| - | - |");

    expect(table?.header.cells).toEqual([
      { from: 2, to: 2 },
      { from: 5, to: 6 },
    ]);
  });

  test("セルの前後の、全角の空白を、中身として残すこと", () => {
    const source =
      "| a | b |\n| - | - |\n| \u3000内訳\u3000 | 100 |\n\u3000 | x";

    const table = readTable(source);

    expect(table?.rows.map((row) => textsOf(source, row))).toEqual([
      ["\u3000内訳\u3000", "100"],
      ["\u3000", "x"],
    ]);
  });

  test("中身の行が無い表も、読むこと", () => {
    expect(readTable("| a |\n| - |")?.rows).toEqual([]);
  });

  test("表でない記法は、読まないこと", () => {
    expect(readTable("本文 | だけ")).toBe(undefined);
  });
});
