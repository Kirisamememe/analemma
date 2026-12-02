import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { collectDefinitions } from "../definitions";
import type { Look } from "../look";
import { planLooks } from "../plan-looks";

const DOCS = [
  "",
  "\n\n",
  "[](https://example.com)",
  "[]()",
  "[ ]( )",
  "[文字](\nhttps://example.com)",
  '[文字](https://example.com\n"題")',
  '[文字](https://example.com "1行目\n2行目")',
  "[a\nb](https://example.com)",
  "*a\nb* と **c\nd** と ~~e\nf~~",
  "`a\nb` と `` ` ``",
  "** ** と **** と ~~~~",
  "#\n# \n## 見出し ##\n見出し\n1行\n---",
  "> # 見出し\n> ===\n> 題\n> ===",
  "<https://example.com> と https://example.com と [^1] と [^]",
  "- [x] a\n- [ ]\n- \n1. b",
  "```\n\n```\n\n    code\n\n---\n***\n",
  "| a | b |\n| - | - |\n| **c** | `d` |",
  "::image[**a**]{#b}\n\n:::note\n中身\n:::",
  "> ```ts\n> code\n> ```\n\n  ```\n  x\n",
  "> `a\n> b` と **c\n> d**\n> [文字](\n> https://example.com)",
  "- [文字](\n  https://example.com)\n- # 題\n\n  本文",
  "[a]: https://example.com\n\n[][a] と [ ][a] と [文字][\na] と [a\n]",
  "[foo bar]: https://example.com\n\n> [文字][foo\n> bar] と [^1] と [^2]\n\n[^1]: 注",
];

const looksAt = (doc: string, cursor?: number): Look[] => {
  const state = EditorState.create({
    doc,
    extensions: [markdownLanguage.extension],
    ...(cursor === undefined ? {} : { selection: { anchor: cursor } }),
  });

  return planLooks({
    state,
    ranges: [{ from: 0, to: doc.length }],
    focused: cursor !== undefined,
    definitions: collectDefinitions(state),
  });
};

const looksAtEveryCursor = (doc: string): Look[] => [
  ...looksAt(doc),
  ...Array.from({ length: doc.length + 1 }, (_, cursor) =>
    looksAt(doc, cursor),
  ).flat(),
];

const isSingleLine = (look: Look, doc: string): boolean =>
  look.kind === "line" || !doc.slice(look.from, look.to).includes("\n");

const isAtLineStart = (look: Look, doc: string): boolean =>
  look.kind !== "line" || look.from === 0 || doc[look.from - 1] === "\n";

describe("エディタに渡せる形", () => {
  for (const doc of DOCS) {
    test(`${JSON.stringify(doc)} の見た目が、どの位置にカーソルがあっても、空の範囲・行をまたいで隠すか置き換える範囲・行の途中から始まる行の見た目を持たないこと`, () => {
      const looks = looksAtEveryCursor(doc);

      expect(
        looks.filter((look) => look.kind !== "line" && look.to <= look.from),
      ).toEqual([]);
      expect(
        looks.filter(
          (look) => look.kind !== "style" && !isSingleLine(look, doc),
        ),
      ).toEqual([]);
      expect(looks.filter((look) => !isAtLineStart(look, doc))).toEqual([]);
    });
  }
});
