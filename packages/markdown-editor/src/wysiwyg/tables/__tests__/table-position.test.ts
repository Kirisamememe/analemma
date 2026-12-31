import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import {
  type CellPick,
  cellPosition,
  drawnRowIndex,
  drawnRowLine,
} from "../table-position";

const TABLE = "| 名前 | 値 |\n| --- | --- |\n| a | 1 |\n|  | 2 |";

const pressedAt = (doc: string, cell?: CellPick): string => {
  const from = doc.includes("\n\n") ? doc.indexOf("\n\n") + 2 : 0;

  const position = cellPosition(
    EditorState.create({ doc, extensions: [markdownLanguage.extension] }),
    { from, ...(cell === undefined ? {} : { cell }) },
  );

  return `${doc.slice(0, position).split("\n").at(-1) ?? ""}▮${doc.slice(position).split("\n")[0] ?? ""}`;
};

describe("描いた表の、クリックしたセルの位置", () => {
  test("中身の行のセルをクリックすると、そのセルの中身の先頭を返すこと", () => {
    expect(pressedAt(`前\n\n${TABLE}`, { line: 2, column: 1 })).toBe(
      "| a | ▮1 |",
    );
  });

  test("3,000 字を超える本文の後ろの表でも、クリックしたセルの中身の先頭を返すこと", () => {
    expect(
      pressedAt(`${"長い段落。".repeat(800)}\n\n${TABLE}`, {
        line: 2,
        column: 1,
      }),
    ).toBe("| a | ▮1 |");
  });

  test("見出しの行のセルをクリックすると、そのセルの中身の先頭を返すこと", () => {
    expect(pressedAt(`前\n\n${TABLE}`, { line: 0, column: 1 })).toBe(
      "| 名前 | ▮値 |",
    );
  });

  test("中身の無いセルをクリックすると、`|` の後ろの空白の後を返すこと", () => {
    expect(pressedAt(`前\n\n${TABLE}`, { line: 3, column: 0 })).toBe(
      "| ▮ | 2 |",
    );
  });

  test("字下げした表でも、クリックしたセルの中身の先頭を返すこと", () => {
    expect(
      pressedAt("  | a | b |\n  | - | - |\n  | 1 | 2 |", {
        line: 2,
        column: 1,
      }),
    ).toBe("  | 1 | ▮2 |");
  });

  test("引用と番号の後ろにある表で、クリックしたセルを元の記法の中で指すこと", () => {
    const doc =
      "> 9. | 名前 | 値 |\n>    | --- | --- |\n>    | a\\|b | 1 |\n>    |  | 2 |";

    expect(pressedAt(doc, { line: 0, column: 0 })).toBe("> 9. | ▮名前 | 値 |");
    expect(pressedAt(doc, { line: 2, column: 1 })).toBe(">    | a\\|b | ▮1 |");
    expect(pressedAt(doc, { line: 3, column: 0 })).toBe(">    | ▮ | 2 |");
  });

  test("先頭に BOM がある本文の、最初の行の表でも、クリックしたセルの中身の先頭を返すこと", () => {
    expect(
      pressedAt("﻿| a | b |\n| - | - |\n| 1 | 2 |", {
        line: 2,
        column: 0,
      }),
    ).toBe("| ▮1 | 2 |");
  });

  test("セルの外をクリックすると、表の先頭を返すこと", () => {
    expect(pressedAt(`前\n\n${TABLE}`)).toBe("▮| 名前 | 値 |");
  });
});

describe("表の記法の行と、描いた表の行", () => {
  test("区切りの行は、描いた表に無いので、見出しの行に対応させること", () => {
    expect([0, 1, 2, 3].map((line) => drawnRowIndex(line))).toEqual([
      0, 0, 1, 2,
    ]);
  });

  test("描いた表の行から、区切りの行を飛ばして、記法の行を求めること", () => {
    expect([0, 1, 2].map((row) => drawnRowLine(row))).toEqual([0, 2, 3]);
  });
});
