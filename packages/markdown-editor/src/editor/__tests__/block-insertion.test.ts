import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { blockInsertion } from "../block-insertion";
import { markdownLanguage } from "../markdown-language";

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
    ["下線で書いた見出し", "a^b\n==="],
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

  test("閉じていないコードブロックでは、その前に置くこと", () => {
    expect(inserted("a\n\n```\nb^\n\nc")).toBe("a\n\n::x\n\n^```\nb\n\nc");
  });

  test.each([
    ["箇条書きの中のコードブロック", "  ^```\n  b\n  ```"],
    ["箇条書きの中の表", " ^ | b | c |\n  | - | - |"],
    ["箇条書きの記号と同じ行のコードブロック", "- ^```\n  b\n  ```"],
    ["引用の中のコードブロック", "> ^```\n> b\n> ```"],
  ])("%sの先頭でも、割らずに、その行の前に置くこと", (_name, scene) => {
    expect(inserted(`- a\n\n${scene}`)).toBe(
      `- a\n\n::x\n\n^${scene.replace(CURSOR, "")}`,
    );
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
