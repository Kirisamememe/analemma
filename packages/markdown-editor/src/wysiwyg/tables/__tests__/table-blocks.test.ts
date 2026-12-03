import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { publicTreeOf } from "../../../testing/public-tree";
import { definitions } from "../../looks/definitions";
import { planTableBlocks } from "../table-blocks";
import { drawingOf } from "../table-drawing";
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

  test("引用と箇条書きの中の表は、行頭の記号と字下げを除いて描くこと", () => {
    expect(blocksIn("> | a |\n> | - |\n\n- | b |\n  | - |")).toEqual([
      "0-15 | a |\n| - |",
      "17-32 | b |\n| - |",
    ]);
  });

  test("引用の中の番号つきの箇条書きでは、公開時と同じ階層に表を描き、開始番号から数えること", () => {
    const doc = "> 9. 前\n> 1. | a |\n>    | - |\n>    | 1 |";

    const state = EditorState.create({
      doc,
      extensions: [markdownLanguage.extension],
    });

    expect(publicTreeOf(doc)).toMatchObject({
      children: [
        {
          type: "blockquote",
          children: [
            {
              type: "list",
              start: 9,
              children: [
                {},
                { type: "listItem", children: [{ type: "table" }] },
              ],
            },
          ],
        },
      ],
    });
    expect(planTableBlocks(state, false)).toMatchObject([
      { context: ["quote", 10], source: TABLE },
    ]);
  });

  test("箇条書きの続きにある引用の表には、記号をもう一度置かず、行頭にカーソルがあれば元の記法を出すこと", () => {
    const doc = "- 親\n  - 子\n\n    > | a |\n    > | - |\n    > | 1 |";

    const state = EditorState.create({
      doc,
      extensions: [markdownLanguage.extension],
    });

    expect(planTableBlocks(state, false)).toMatchObject([
      { context: ["indent", "indent", "quote"], source: TABLE },
    ]);
    expect(blocksIn(doc, doc.indexOf(">"))).toEqual([]);
  });

  test("引用の中の表でも、セル内の `>` やエスケープした縦線を残すこと", () => {
    const doc = "> > A | B\n> > :--- | ---:\n> > a\\|b | > c";
    expect(
      planTableBlocks(
        EditorState.create({ doc, extensions: [markdownLanguage.extension] }),
        false,
      ),
    ).toMatchObject([
      {
        context: ["quote", "quote"],
        source: "|A | B\n|:--- | ---:\n|a\\|b | > c",
      },
    ]);
  });

  test.each(["> -----: | ---:", ">      - | -"])(
    "列を空白でそろえた表で区切りや先頭のセルが箇条書きの記号と同じでも、公開時と同じ行を描くこと(%s)",
    (delimiter) => {
      const doc = `>   備考 | 価格\n${delimiter}\n>      - | 100\n>     >5 | 500\n>   通常 | 200`;

      const state = EditorState.create({
        doc,
        extensions: [markdownLanguage.extension, definitions],
      });

      const rows = [
        ["備考", "価格"],
        ["-", "100"],
        [">5", "500"],
        ["通常", "200"],
      ];

      expect(publicTreeOf(doc)).toMatchObject({
        children: [
          {
            type: "blockquote",
            children: [
              {
                type: "table",
                children: rows.map((row) => ({
                  children: row.map((value) => ({ children: [{ value }] })),
                })),
              },
            ],
          },
        ],
      });

      const drawn = planTableBlocks(state, false).flatMap(({ source }) => {
        const table = drawingOf({ source, names: state.field(definitions) });
        return [...(table?.cells.values() ?? [])].map((row) =>
          row.map((cell) => cell.map((run) => run.text).join("")),
        );
      });

      expect(drawn).toEqual(rows);
    },
  );

  test("長い本文の終わりにある表も、置き換えること", () => {
    const head = "本文の段落。\n\n".repeat(600);

    expect(blocksIn(`${head}${TABLE}`)).toHaveLength(1);
  });
});

describe("表の外にある参照の定義", () => {
  const source = "| [A][a] |\n| --- |\n| [^n] |";
  const rootFontSize = 16;

  const widget = (state: EditorState) =>
    tableWidget({ source, names: state.field(definitions) }, rootFontSize);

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
