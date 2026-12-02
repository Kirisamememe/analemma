import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { definitions } from "../../looks/definitions";
import { planTableBlocks } from "../table-blocks";
import { tableSizes } from "../table-metrics";
import { tableWidget } from "../table-widget";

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

describe("表の外にある参照の定義", () => {
  const source = "| [A][a] |\n| --- |\n| [^n] |";
  const sizes = tableSizes(16);

  const widget = (state: EditorState) =>
    tableWidget({ source, names: state.field(definitions) }, sizes);

  const state = EditorState.create({
    doc: source,
    extensions: [markdownLanguage.extension, definitions],
  });

  test.each(["[a]: /a", "[^n]: 注"])(
    "定義 %s を足した時と消した時に、表を描き直すこと",
    (definition) => {
      const added = state.update({
        changes: { from: source.length, insert: `\n\n${definition}` },
      }).state;

      const removed = added.update({
        changes: { from: source.length, to: added.doc.length },
      }).state;

      expect(widget(added).eq(widget(state))).toBe(false);
      expect(widget(removed).eq(widget(added))).toBe(false);
    },
  );

  test("表の外の段落を編集しても、同じ定義を使う表は描き直さないこと", () => {
    const next = state.update({
      changes: { from: source.length, insert: "\n\n本文" },
    }).state;

    expect(widget(next).eq(widget(state))).toBe(true);
  });
});
