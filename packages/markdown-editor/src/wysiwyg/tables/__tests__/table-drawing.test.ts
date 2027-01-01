import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "@analemma/markdown-parser";

import {
  type BodyPatch,
  bodyPatch,
  drawingOf,
  type RowCells,
  splitTable,
} from "../table-drawing";

/** 公開サイトと同じ解析器の構文木のうち、表の比較に使うもの。 */
type Published = {
  /** ノードの名前。 */
  readonly type: string;
  /** 文字のノードの中身。 */
  readonly value?: string | undefined;
  /** 表の、列の寄せ方。 */
  readonly align?: readonly (string | null)[] | null | undefined;
  /** 子のノード。 */
  readonly children?: readonly Published[] | undefined;
};

const HEAD = "| 名前 | 値 |\n| --- | --- |";
const NAMES = { links: new Set<string>(), footnotes: new Set<string>() };
const parser = createMarkdownParser();

const textsOf = (row: RowCells | undefined): string[] =>
  (row ?? []).map((cell) => cell.map(({ text }) => text).join(""));

const drawnTable = (source: string): unknown => {
  const drawing = drawingOf({ source, names: NAMES });

  return (
    drawing && {
      aligns: drawing.aligns,
      rows: drawing.rows.map((row) => textsOf(row)),
    }
  );
};

const plainText = (node: Published): string =>
  node.value ?? (node.children ?? []).map((child) => plainText(child)).join("");

const publishedTable = (source: string): unknown => {
  const [table]: readonly Published[] = parser.parse(source).tree.children;

  return {
    aligns: (table?.align ?? []).map((align) => align ?? "none"),
    rows: (table?.children ?? []).map((row) =>
      (row.children ?? []).map((cell) => plainText(cell)),
    ),
  };
};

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

describe("表の描画に使うデータ", () => {
  test("見出しの行と、中身の行の、セルの中身を、記号を除いて読むこと", () => {
    expect(
      drawnTable(
        "| 名前 | 値 |\n| --- | --- |\n| **a** | `b\\|c` |\n| d | e |",
      ),
    ).toEqual({
      aligns: ["none", "none"],
      rows: [
        ["名前", "値"],
        ["a", "b|c"],
        ["d", "e"],
      ],
    });
  });

  test("両端の `|` を書いていない表も、同じように読むこと", () => {
    expect(drawnTable("a | b\n--- | ---\n1 | 2")).toEqual({
      aligns: ["none", "none"],
      rows: [
        ["a", "b"],
        ["1", "2"],
      ],
    });
  });

  test("区切りの行から、列の寄せ方を読むこと", () => {
    expect(
      drawingOf({
        source: "| a | b | c | d |\n| :-- | :-: | --: | --- |",
        names: NAMES,
      })?.aligns,
    ).toEqual(["left", "center", "right", "none"]);
  });

  test("セルの足りない行は、空のセルで埋め、多い行は、列の数で切ること", () => {
    expect(drawnTable("| a | b |\n| - | - |\n| 1 |\n| 2 | 3 | 4 |")).toEqual({
      aligns: ["none", "none"],
      rows: [
        ["a", "b"],
        ["1", ""],
        ["2", "3"],
      ],
    });
  });

  test("セルの前後の、全角の空白を、中身として残すこと", () => {
    expect(
      drawnTable(
        "| a | b |\n| - | - |\n| \u3000内訳\u3000 | 100 |\n\u3000 | x",
      ),
    ).toEqual({
      aligns: ["none", "none"],
      rows: [
        ["a", "b"],
        ["\u3000内訳\u3000", "100"],
        ["\u3000", "x"],
      ],
    });
  });

  test.each([
    "| 名前 | 値 |\n| --- | --- |\n| **a** | `b\\|c` |\n| d | e |",
    "a | b\n--- | ---\n1 | 2",
    "| a | b | c | d |\n| :-- | :-: | --: | --- |\n| 1 | 2 | 3 | 4 |",
    "| a | b |\n| - | - |\n| \u3000内訳\u3000 | 100 |\n\u3000 | x",
    "| a | b |\n| - | - |\n|  | x |\n| y |   |",
    "|a|b|\n|-|-|\n|\t1 \t|2|",
  ])(
    "読み取ったセルの中身と列の寄せ方が、公開サイトと同じ解析器の結果と一致すること(%j)",
    (source) => {
      expect(drawnTable(source)).toEqual(publishedTable(source));
    },
  );

  test("中身の行が無い表は、見出しの行だけを読むこと", () => {
    expect(drawnTable("| a |\n| - |")).toEqual({
      aligns: ["none"],
      rows: [["a"]],
    });
  });

  test("表でない記法は、読まないこと", () => {
    expect(drawingOf({ source: "本文 | だけ", names: NAMES })).toBe(undefined);
  });
});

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

  test("途中の行を削除したら、その行だけを除くこと", () => {
    expect(outlineOf(ROWS, ["| a | 1 |", "| c | 3 |"])).toEqual({
      start: 1,
      removed: 1,
      lines: [],
    });
  });

  test("同じ行が続く所で行を削除しても、残す行を、前と後ろで二重に数えないこと", () => {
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

  test("入れる行に、描画に使うデータとして、その行のセルの中身を持たせること", () => {
    const [row] =
      patchOf(ROWS, ["| a | **太字** |", ...ROWS.slice(1)])?.rows ?? [];

    expect(textsOf(row?.row)).toEqual(["a", "太字"]);
    expect(row?.row[1]?.map(({ names }) => names)).toEqual([["mde-strong"]]);
  });

  test("入れる行のセルも、列の数にそろえること", () => {
    const [short, long] =
      patchOf(ROWS, ["| a |", "| b | 2 | x |", ...ROWS.slice(2)])?.rows ?? [];

    expect(textsOf(short?.row)).toEqual(["a", ""]);
    expect(textsOf(long?.row)).toEqual(["b", "2"]);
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
