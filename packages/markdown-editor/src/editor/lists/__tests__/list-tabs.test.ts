import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { publicTreeOf } from "../../../testing/public-tree";
import { markdownLanguage } from "../../markdown-language";
import { selectedItems } from "../list-items";
import { spacedIndentation } from "../list-tabs";

const spaced = (doc: string, anchor?: number): string => {
  const state = EditorState.create({
    doc,
    extensions: [markdownLanguage.extension],
    selection:
      anchor === undefined ? { anchor: 0, head: doc.length } : { anchor },
  });

  return state
    .update({ changes: spacedIndentation(state, selectedItems(state)) })
    .state.sliceDoc();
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

  test("コードブロックの行では、字下げとして読まれる桁より後ろのタブ文字を、残すこと", () => {
    expect(spaced("- a\n\n\t```\n\t\tx\n\t```")).toBe(
      "- a\n\n    ```\n    \tx\n    ```",
    );
  });

  test.each([
    ["<div>", "</div>"],
    ["<!--", "-->"],
    ["<?x", "?>"],
  ])(
    "HTML の行でも、字下げとして読まれる桁より後ろのタブ文字を、残すこと(%s)",
    (open, close) => {
      expect(spaced(`- a\n\n\t${open}\n\t\tx\n\t${close}`)).toBe(
        `- a\n\n    ${open}\n    \tx\n    ${close}`,
      );
    },
  );

  test("記号と同じ行から始まるコードブロックでも、記号の直後のタブ文字を、空白にすること", () => {
    expect(spaced("- a\n-\t```\n\tx\n\t```")).toBe(
      "- a\n-   ```\n    x\n    ```",
    );
  });

  test("深く字下げした段落でも、字下げのタブ文字を空白にすること", () => {
    expect(spaced("- a\n\n\t\t\tx")).toBe("- a\n\n            x");
    expect(spaced("- a\n\n\t\tx")).toBe("- a\n\n        x");
    expect(publicTreeOf(spaced("- a\n\n\t\tx"))).toEqual(
      publicTreeOf("- a\n\n\t\tx"),
    );
  });

  test("段落の続きの行が、番号と、タブ文字で始まっていても、そのタブ文字を、残すこと", () => {
    expect(spaced("- a\n  2.\tb")).toBe("- a\n  2.\tb");
  });

  test("引用の中で選んだ項目の字下げだけを書き換えること", () => {
    expect(spaced("> - a\n> \t- b\n> 1. c\n> \t- d", 2)).toBe(
      "> - a\n>   - b\n> 1. c\n> \t- d",
    );
  });

  test("引用の中の箇条書きの最初の行でも、引用の記号の後ろのタブ文字を空白にすること", () => {
    expect(spaced(">\t- a\n>\t  - b\n>\t- c", 3)).toBe(
      ">   - a\n>     - b\n>\t- c",
    );
  });

  test("フェンスの行では、フェンスより前のタブ文字を、すべて空白にすること", () => {
    expect(spaced("- a\n\n  ```\n  x\n  \t```")).toBe(
      "- a\n\n  ```\n  x\n    ```",
    );
  });

  test("引用の中のコードブロックでは、行ごとの、引用の中身が始まる桁から数えること", () => {
    expect(spaced("- a\n\n  >```\n  >\tx\n  >```")).toBe(
      "- a\n\n  >```\n  > x\n  >```",
    );
  });

  test("選択範囲にある項目と、その中の項目だけを書き換えること", () => {
    expect(spaced("- a\n\t- b\n1. c\n\t- d\n\n段落\n\n- e\n\t- f", 0)).toBe(
      "- a\n    - b\n1. c\n\t- d\n\n段落\n\n- e\n\t- f",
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
    ">\t- a\n>\t  - b\n>\t- c",
    "- a\n\n  ```\n  x\n  \t```\n\n  続き",
    "- a\n\n  >```\n  >\tx\n  >```",
    "-\t  x\n\t\t\ty",
    "-\t\tx\n\t  \ty",
  ])("空白にしても、公開用の解析器の構文木が変わらないこと(%j)", (doc) => {
    expect(publicTreeOf(spaced(doc))).toEqual(publicTreeOf(doc));
  });
});
