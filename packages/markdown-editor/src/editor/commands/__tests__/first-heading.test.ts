import { history, undo } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../markdown-language";
import { firstHeadingChange, firstHeadingText } from "../first-heading";

const stateOf = (doc: string, cursor = 0): EditorState =>
  EditorState.create({
    doc,
    extensions: [markdownLanguage.extension, history()],
    selection: { anchor: cursor },
  });

const written = (doc: string, title: string): string | null => {
  const state = stateOf(doc);
  const spec = firstHeadingChange(state, title);

  return spec === null ? null : state.update(spec).state.sliceDoc();
};

describe("最初の H1 を読む", () => {
  test.each([
    { name: "ATX の見出し", doc: "# Title\n\nbody", expected: "Title" },
    {
      name: "末尾に # のある見出し",
      doc: "# Title ##\n\nbody",
      expected: "Title",
    },
    { name: "Setext の見出し", doc: "Title\n===\n\nbody", expected: "Title" },
    {
      name: "記号を除いたプレーンテキストにする",
      doc: "# **Bold** and `code`",
      expected: "Bold and code",
    },
    { name: "前にある H2 を飛ばす", doc: "## Sub\n\n# Main", expected: "Main" },
    { name: "中身の無い見出し", doc: "#", expected: "" },
    { name: "2つ目以降を数えない", doc: "# A\n\n# B", expected: "A" },
  ])("$name", ({ doc, expected }) => {
    expect(firstHeadingText(stateOf(doc))).toBe(expected);
  });

  test("H1 が無ければ null を返す", () => {
    expect(firstHeadingText(stateOf("## Sub\n\ntext"))).toBeNull();
    expect(firstHeadingText(stateOf(""))).toBeNull();
  });

  test.each([
    { name: "コードブロックの中", doc: "```\n# code\n```\n\n# Real" },
    { name: "引用の中", doc: "> # quoted\n\n# Real" },
    { name: "箇条書きの中", doc: "- # item\n\n# Real" },
  ])("$name の # は数えず、その後ろの H1 を返す", ({ doc }) => {
    expect(firstHeadingText(stateOf(doc))).toBe("Real");
  });

  test("最上位の H1 が無ければ、引用や箇条書きの中の # があっても null を返す", () => {
    expect(firstHeadingText(stateOf("> # quoted\n\n- # item"))).toBeNull();
  });
});

describe("最初の H1 を書く", () => {
  test("見出しの文字だけを置き換え、末尾の # を残す", () => {
    expect(written("# Old ##\n\nbody", "New")).toBe("# New ##\n\nbody");
  });

  test("Setext の見出しは、ATX にして書く", () => {
    expect(written("Old\n===\n\nbody", "- New")).toBe("# - New\n\nbody");
  });

  test("2つ目の H1 とコード例の # は変えない", () => {
    expect(written("```\n# x\n```\n\n# A\n\n# B", "New")).toBe(
      "```\n# x\n```\n\n# New\n\n# B",
    );
  });

  test("中身の無い見出しに、空白を挟んで書く", () => {
    expect(written("#", "New")).toBe("# New");
    expect(written("# ", "New")).toBe("# New");
    expect(written("# ##", "New")).toBe("# New ##");
  });

  test("H1 が無ければ、本文の先頭に足す", () => {
    expect(written("text", "New")).toBe("# New\n\ntext");
    expect(written("## Sub\n", "New")).toBe("# New\n\n## Sub\n");
  });

  test("本文が空なら、見出しだけにする", () => {
    expect(written("", "New")).toBe("# New\n");
    expect(written(" \n", "New")).toBe("# New\n");
  });

  test("タイトルの改行は空白1つにし、前後の空白は取る", () => {
    expect(written("# Old", "a\r\n\nb")).toBe("# a b");
    expect(written("# Old", "  New  ")).toBe("# New");
  });

  test("記号として解釈される文字は escape して書き、読むと同じプレーンテキストに戻る", () => {
    const title = "Hello, **world** <3";
    const state = stateOf("# Old\n\nbody");
    const spec = firstHeadingChange(state, title);
    const next = spec === null ? state : state.update(spec).state;

    expect(next.sliceDoc()).toBe(
      String.raw`# Hello, \*\*world\*\* \<3` + "\n\nbody",
    );
    expect(firstHeadingText(next)).toBe(title);
  });

  test("プレーンテキストが違えば、見出しの書式は外れる", () => {
    expect(written("# *Hello* `x`", "Hello x!")).toBe("# Hello x!");
  });

  test("本文の途中のカーソルを、同じ文字の前に保つ", () => {
    const doc = "# Old\n\nbody";
    const state = stateOf(doc, doc.indexOf("dy"));
    const spec = firstHeadingChange(state, "Longer title");
    const next = spec === null ? state : state.update(spec).state;

    expect(next.sliceDoc(0)).toBe("# Longer title\n\nbody");
    expect(next.sliceDoc(next.selection.main.head)).toBe("dy");
  });

  test("1回の取り消しで、書く前の本文に戻る", () => {
    const state = stateOf("# Old\n\nbody");
    const spec = firstHeadingChange(state, "New");
    const next = spec === null ? state : state.update(spec).state;
    let undone = next;

    undo({
      state: next,
      dispatch: (transaction) => {
        undone = transaction.state;
      },
    });

    expect(undone.sliceDoc()).toBe("# Old\n\nbody");
  });
});

describe("プレーンテキストが同じなら書かない", () => {
  test.each([
    { name: "書式の付いた見出し", doc: "# *Hello* `x`", title: "Hello x" },
    { name: "改行の違い", doc: "# A B", title: "A\nB" },
    { name: "前後の空白の違い", doc: "# A", title: " A " },
    { name: "H1 が無く、タイトルが空", doc: "text", title: "" },
  ])("$name", ({ doc, title }) => {
    expect(written(doc, title)).toBeNull();
  });
});
