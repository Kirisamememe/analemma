import { undo } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { sceneState } from "../../../testing/editor-scene";
import { markdownLanguage, wholeSyntaxTree } from "../../markdown-language";
import { blockInsertion } from "../block-insertion";

const CURSOR = "^";

const stateOf = (scene: string): EditorState =>
  EditorState.create({
    doc: scene.replace(CURSOR, ""),
    extensions: [markdownLanguage.extension],
    selection: { anchor: scene.indexOf(CURSOR) },
  });

const shown = (state: EditorState): string => {
  const at = state.selection.main.head;

  return `${state.sliceDoc(0, at)}${CURSOR}${state.sliceDoc(at)}`;
};

const inserted = (scene: string, block = "::x"): string => {
  const state = stateOf(scene);

  return shown(state.update(blockInsertion(state, block)).state);
};

describe("ブロックの差し込み", () => {
  test("文の途中では、文を割らずに、行の後ろに置くこと", () => {
    expect(inserted("a^b\n\nc")).toBe("ab\n\n::x\n\n^c");
    expect(inserted("a^b")).toBe("ab\n\n::x\n\n^");
  });

  test("行の初めでは、その行の前に置くこと", () => {
    expect(inserted("a\n\n^bc")).toBe("a\n\n::x\n\n^bc");
    expect(inserted("^bc")).toBe("::x\n\n^bc");
  });

  test("空行では、その行に置き、空行を増やしすぎないこと", () => {
    expect(inserted("a\n\n^\n\nb")).toBe("a\n\n::x\n\n^b");
    expect(inserted("a\n^\nb")).toBe("a\n\n::x\n\n^b");
    expect(inserted("^")).toBe("::x\n\n^");
  });

  test("空白だけの行では、空白を残さないこと", () => {
    expect(inserted("a\n\n  ^\n\nb")).toBe("a\n\n::x\n\n^b");
  });

  test("カーソルを、差し込んだブロックの次の行の初めに置くこと", () => {
    expect(inserted("a^\n\n\n\nb")).toBe("a\n\n::x\n\n^\n\nb");
  });

  test("複数行のブロックも、そのまま置くこと", () => {
    expect(inserted("a^\n\nb", "```\nx\n```")).toBe("a\n\n```\nx\n```\n\n^b");
  });

  test.each([
    ["表", "| a | b |\n| - | - |\n| c^ | d |"],
    ["コードブロック", "```\na^b\n\nc\n```"],
    ["コードブロックの空行", "```\na\n^\nc\n```"],
    ["directive", "::im^age{#a}"],
    ["Setext の見出し", "a^b\n==="],
    ["HTML のブロック", "<div>\na^b\n</div>"],
    ["HTML のブロックの空行", "<pre>\na\n^\nb\n</pre>"],
    ["HTML のコメント", "<!--\na^b\n-->"],
    ["HTML の処理命令", "<?a\nb^c\n?>"],
  ])("%sの中では、割らずに、後ろに置くこと", (_name, scene) => {
    expect(inserted(`${scene}\n\nz`)).toBe(
      `${scene.replace(CURSOR, "")}\n\n::x\n\n^z`,
    );
  });

  test("ブロックの先頭では、その前に置くこと", () => {
    expect(inserted("a\n\n^```\nb\n```")).toBe("a\n\n::x\n\n^```\nb\n```");
  });

  test.each([
    ["コードブロック", "```\nb^\n\nc"],
    ["HTML のコメント", "<!--\nb^\n\nc"],
    ["HTML のブロック", "<pre>\nb^\n\nc"],
    ["HTML の処理命令", "<?b\nc^"],
  ])("閉じていない%sでは、その前に置くこと", (_name, scene) => {
    expect(inserted(`a\n\n${scene}`)).toBe(
      `a\n\n::x\n\n^${scene.replace(CURSOR, "")}`,
    );
  });

  test.each([
    ["入れ子の項目", "- a\n  - b^\n    - c\n\n  d"],
    ["項目の中の空行", "- a\n^\n  b"],
    ["項目の中のコードブロックの先頭", "- a\n\n  ^```\n  b\n  ```"],
    ["項目の中の表の先頭", "1. a\n\n  ^ | b | c |\n   | - | - |"],
    ["項目の中の、閉じていないコードブロック", "- a\n  - b\n\n    ```\n    c^"],
  ])("%sでは、一番外の項目の後ろに置くこと", (_name, scene) => {
    expect(inserted(`${scene}\n\nz`)).toBe(
      `${scene.replace(CURSOR, "")}\n\n::x\n\n^z`,
    );
  });

  test("一番外の項目の間には、箇条書きを分けて置くこと", () => {
    expect(inserted("- a^\n- b")).toBe("- a\n\n::x\n\n^- b");
    expect(inserted("1. a\n^2. b")).toBe("1. a\n\n::x\n\n^2. b");
    expect(inserted("- a\n\n^\n\n- b")).toBe("- a\n\n::x\n\n^- b");
  });

  test.each([
    ["引用", "> a^\n> b"],
    ["引用の中の空行", "> a\n>^\n> b"],
    ["引用の中のコードブロックの先頭", "> a\n>\n> ^```\n> b\n> ```"],
  ])("%sでは、引用を割らずに、後ろに置くこと", (_name, scene) => {
    expect(inserted(`${scene}\n\nz`)).toBe(
      `${scene.replace(CURSOR, "")}\n\n::x\n\n^z`,
    );
  });

  test("カーソルがどこにあっても、本文の直下の directive になること", () => {
    const doc = [
      "# a\n文\n続き",
      "見出し\n===",
      "- a\n\n  ```\n  b\n\n  c\n  ```\n  - d\n\n    | e |\n    | - |\n\n- f",
      "1. g\n   > h\n   >\n   > i\n2. j",
      "> k\n>\n> - l\n>\n> ```\n> m\n> ```",
      "| n |\n| - |\n| o |",
      "<pre>\np\n\nq\n</pre>",
      "<!--\nr\n\ns\n-->",
      "[t]: https://example.com\n\n[^u]: 脚注\n\n---",
      "```\nv\n\nw",
    ].join("\n\n");

    const misplaced = Array.from(
      { length: doc.length + 1 },
      (_value, anchor) => anchor,
    ).filter((anchor) => {
      const state = EditorState.create({
        doc,
        extensions: [markdownLanguage.extension],
        selection: { anchor },
      });

      const next = state.update(blockInsertion(state, "::x")).state;

      return (
        wholeSyntaxTree(next).topNode.getChildren("LeafDirective").length !== 1
      );
    });

    expect(misplaced).toEqual([]);
  });

  test("選んだ文字を、消さないこと", () => {
    const state = EditorState.create({
      doc: "abc\n\nd",
      extensions: [markdownLanguage.extension],
      selection: { anchor: 1, head: 2 },
    });

    expect(shown(state.update(blockInsertion(state, "::x")).state)).toBe(
      "abc\n\n::x\n\n^d",
    );
  });
});

describe("取り消し", () => {
  test("打った直後に差し込んでも、1回の取り消しで、差し込みだけが戻ること", () => {
    const typed = sceneState("a‸");

    const afterTyping = typed.update({
      changes: { from: 1, insert: "b" },
      selection: { anchor: 2 },
      userEvent: "input.type",
    }).state;

    const withBlock = afterTyping.update(
      blockInsertion(afterTyping, "::x"),
    ).state;

    let undone = withBlock;

    undo({
      state: withBlock,
      dispatch: (transaction) => {
        undone = transaction.state;
      },
    });

    expect(withBlock.sliceDoc()).toBe("ab\n\n::x\n\n");
    expect(undone.sliceDoc()).toBe("ab");
  });

  test("差し込んだ直後に打っても、1回の取り消しで、打った文字だけが戻ること", () => {
    const start = sceneState("a‸");
    const withBlock = start.update(blockInsertion(start, "::x")).state;
    const at = withBlock.selection.main.head;

    const afterTyping = withBlock.update({
      changes: { from: at, insert: "b" },
      selection: { anchor: at + 1 },
      userEvent: "input.type",
    }).state;

    let undone = afterTyping;

    undo({
      state: afterTyping,
      dispatch: (transaction) => {
        undone = transaction.state;
      },
    });

    expect(afterTyping.sliceDoc()).toBe("a\n\n::x\n\nb");
    expect(undone.sliceDoc()).toBe("a\n\n::x\n\n");
  });
});
