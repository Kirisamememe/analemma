import { history, undo } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import {
  firstHeadingChange,
  firstHeadingText,
  isFirstHeading,
} from "../first-heading";
import { markdownLanguage } from "../markdown-language";

const stateOf = (doc: string, cursor = 0): EditorState =>
  EditorState.create({
    doc,
    extensions: [markdownLanguage.extension, history()],
    selection: { anchor: cursor },
  });

const written = (doc: string, title: string): string => {
  const state = stateOf(doc);

  return state.update(firstHeadingChange(state, title)).state.sliceDoc();
};

describe("最初の H1 を読む", () => {
  test.each([
    { name: "ATX の見出し", doc: "# Title\n\nbody", expected: "Title" },
    {
      name: "閉じの # のある見出し",
      doc: "# Title ##\n\nbody",
      expected: "Title",
    },
    { name: "Setext の見出し", doc: "Title\n===\n\nbody", expected: "Title" },
    {
      name: "記法をそのまま残す",
      doc: "# **Bold** and `code`",
      expected: "**Bold** and `code`",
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
  test("見出しの文字だけを置き換え、閉じの # を残す", () => {
    expect(written("# Old ##\n\nbody", "New")).toBe("# New ##\n\nbody");
  });

  test("Setext の下線を残す", () => {
    expect(written("Old\n===\n\nbody", "New")).toBe("New\n===\n\nbody");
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

  test("本文の途中のカーソルを、同じ文字の前に保つ", () => {
    const doc = "# Old\n\nbody";
    const state = stateOf(doc, doc.indexOf("dy"));
    const next = state.update(firstHeadingChange(state, "Longer title")).state;

    expect(next.sliceDoc(0)).toBe("# Longer title\n\nbody");
    expect(next.sliceDoc(next.selection.main.head)).toBe("dy");
  });

  test("書いた後は、同じタイトルを読める", () => {
    const title = "Hello, **world**";
    const state = stateOf("# Old\n\nbody");
    const next = state.update(firstHeadingChange(state, title)).state;

    expect(firstHeadingText(next)).toBe(title);
    expect(isFirstHeading(next, title)).toBe(true);
  });

  test("1回の取り消しで、書く前の本文に戻る", () => {
    const state = stateOf("# Old\n\nbody");
    const next = state.update(firstHeadingChange(state, "New")).state;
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

describe("タイトルが同じかを確かめる", () => {
  test("改行や前後の空白の違いは、同じとみなす", () => {
    expect(isFirstHeading(stateOf("# A B"), "A\nB")).toBe(true);
    expect(isFirstHeading(stateOf("# A"), " A ")).toBe(true);
    expect(isFirstHeading(stateOf("# A"), "B")).toBe(false);
    expect(isFirstHeading(stateOf("text"), "A")).toBe(false);
  });
});
