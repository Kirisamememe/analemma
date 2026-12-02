import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { createMarkdown, toHtml } from "@analemma/markdown-parser";

import { spacedIndentation } from "../list-tabs";
import { markdownLanguage } from "../markdown-language";

const markdown = createMarkdown();

const htmlOf = (doc: string): string =>
  toHtml(markdown.render(markdown.parse(doc)).tree);

const spaced = (doc: string, anchor = 0): string => {
  const state = EditorState.create({
    doc,
    extensions: [markdownLanguage.extension],
    selection: { anchor },
  });

  return state.update({ changes: spacedIndentation(state) }).state.sliceDoc();
};

describe("箇条書きの字下げのタブ文字", () => {
  test("字下げのタブ文字を、次の4桁の区切りまでの空白にすること", () => {
    expect(spaced("- a\n\t- b\n\t\t- c")).toBe("- a\n    - b\n        - c");
    expect(spaced("- a\n  \t- b")).toBe("- a\n    - b");
  });

  test("記号の直後のタブ文字も、空白にすること", () => {
    expect(spaced("-\ta\n\t-\tb")).toBe("-   a\n    -   b");
    expect(spaced("1.\ta\n2.\tb")).toBe("1.  a\n2.  b");
  });

  test("引用の中の箇条書きでは、行の初めからの桁で数えること", () => {
    expect(spaced("> - a\n> \t- b", 2)).toBe("> - a\n>   - b");
  });

  test("続きの行の初めのタブ文字も、空白にし、行の途中のタブ文字は、残すこと", () => {
    expect(spaced("- a\tb\n\t続き\tの行")).toBe("- a\tb\n    続き\tの行");
  });

  test("コードブロックの行では、項目の中身が始まる桁より後ろのタブ文字を、残すこと", () => {
    expect(spaced("- a\n\n\t```\n\t\tx\n\t```")).toBe(
      "- a\n\n    ```\n    \tx\n    ```",
    );
    expect(spaced("- a\n\n\t\t\tx")).toBe("- a\n\n    \t\tx");
  });

  test("選択にある箇条書きと、それに続く箇条書きだけを、書き換えること", () => {
    expect(spaced("- a\n\t- b\n1. c\n\t- d\n\n段落\n\n- e\n\t- f", 0)).toBe(
      "- a\n    - b\n1. c\n    - d\n\n段落\n\n- e\n\t- f",
    );
  });

  test("選択が、箇条書きの外にあれば、何も書き換えないこと", () => {
    expect(spaced("段落\n\n- a\n\t- b", 0)).toBe("段落\n\n- a\n\t- b");
  });

  test.each([
    "- a\n\t- b\n\t\t- c",
    "-\ta\n\t-\tb",
    "1.\ta\n\t1.\tx\n\t2.\ty\n2.\tb",
    "- a\n\n\t```\n\t\tx\n\t```",
    "- a\n\n\t\t\tx",
    "- a\n\t続き\n\n\t段落",
    "- a\n  \t- b\n \t  - c",
    "- [ ] a\n\t- [x] b",
  ])(
    "空白にしても、公開サイトと同じ解析器の HTML が変わらないこと(%j)",
    (doc) => {
      expect(htmlOf(spaced(doc))).toBe(htmlOf(doc));
    },
  );
});
