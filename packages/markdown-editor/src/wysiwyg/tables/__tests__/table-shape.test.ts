import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "@analemma/markdown-parser";

import { readTable, type TableRow } from "../table-shape";

/** 構文木のノードの、端の位置。 */
type Point = {
  /** 本文の文字列の中の位置。 */
  readonly offset?: number | undefined;
};

/** 構文木のノードの、本文の中の範囲。 */
type Span = {
  /** 始まり。 */
  readonly start: Point;
  /** 終わり。 */
  readonly end: Point;
};

/** 公開サイトと同じ解析器の構文木のうち、表の見比べに使うもの。 */
type Published = {
  /** ノードの名前。 */
  readonly type: string;
  /** 表の、列の寄せ方。 */
  readonly align?: readonly (string | null)[] | null | undefined;
  /** 子のノード。 */
  readonly children?: readonly Published[] | undefined;
  /** 本文の中の範囲。 */
  readonly position?: Span | undefined;
};

const parser = createMarkdownParser();

const cellText = (source: string, cell: Published): string =>
  source.slice(
    cell.children?.[0]?.position?.start.offset ?? 0,
    cell.children?.at(-1)?.position?.end.offset ?? 0,
  );

const publishedTable = (source: string): unknown => {
  const [table]: readonly Published[] = parser.parse(source).tree.children;

  return {
    aligns: (table?.align ?? []).map((align) => align ?? "none"),
    rows: (table?.children ?? []).map((row) =>
      (row.children ?? []).map((cell) => cellText(source, cell)),
    ),
  };
};

const readShape = (source: string): unknown => {
  const table = readTable(source);

  return {
    aligns: table?.aligns,
    rows: [table?.header, ...(table?.rows ?? [])].map((row) =>
      textsOf(source, row),
    ),
  };
};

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

  test.each([
    "| 名前 | 値 |\n| --- | --- |\n| **a** | `b\\|c` |\n| d | e |",
    "a | b\n--- | ---\n1 | 2",
    "| a | b | c | d |\n| :-- | :-: | --: | --- |\n| 1 | 2 | 3 | 4 |",
    "| a | b |\n| - | - |\n| \u3000内訳\u3000 | 100 |\n\u3000 | x",
    "| a | b |\n| - | - |\n|  | x |\n| y |   |",
    "|a|b|\n|-|-|\n|\t1 \t|2|",
  ])("公開サイトと同じ解析器と、同じセルと寄せ方に読むこと(%j)", (source) => {
    expect(readShape(source)).toEqual(publishedTable(source));
  });

  test("中身の行が無い表も、読むこと", () => {
    expect(readTable("| a |\n| - |")?.rows).toEqual([]);
  });

  test("表でない記法は、読まないこと", () => {
    expect(readTable("本文 | だけ")).toBe(undefined);
  });
});
