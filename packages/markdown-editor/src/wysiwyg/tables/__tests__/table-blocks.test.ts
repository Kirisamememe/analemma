import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { planTableBlocks } from "../table-blocks";

const TABLE = "| a |\n| - |\n| 1 |";

const blocksIn = (doc: string, cursor?: number): string[] =>
  planTableBlocks(
    EditorState.create({
      doc,
      extensions: [markdownLanguage.extension],
      ...(cursor === undefined ? {} : { selection: { anchor: cursor } }),
    }),
    cursor !== undefined,
  ).map(({ from, source, to }) => `${String(from)}-${String(to)} ${source}`);

describe("部品に置き換えて描く表", () => {
  test("本文の一番外の表を、行の初めから行の終わりまで、置き換えること", () => {
    expect(blocksIn(`前\n\n${TABLE}\n\n後`)).toEqual([`3-20 ${TABLE}`]);
    expect(blocksIn(`  ${TABLE}`)).toEqual([`0-19 ${TABLE}`]);
  });

  test("選択が、表の行に触れている間は、置き換えないこと", () => {
    expect(
      [3, 10, 20, 21].map(
        (cursor) => blocksIn(`前\n\n${TABLE}\n\n後`, cursor).length,
      ),
    ).toEqual([0, 0, 0, 1]);
  });

  test("フォーカスが無ければ、選択が表に触れていても、置き換えること", () => {
    expect(blocksIn(TABLE)).toHaveLength(1);
  });

  test("引用と箇条書きの中の表は、置き換えないこと", () => {
    expect(blocksIn("> | a |\n> | - |\n\n- | b |\n  | - |")).toEqual([]);
  });

  test("長い本文の終わりにある表も、置き換えること", () => {
    const head = "本文の段落。\n\n".repeat(600);

    expect(blocksIn(`${head}${TABLE}`)).toHaveLength(1);
  });
});
