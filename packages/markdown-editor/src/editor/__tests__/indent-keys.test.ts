import { EditorState, type StateCommand } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { indentKeys, indentWithTab, outdentWithTab } from "../indent-keys";
import { markdownLanguage } from "../markdown-language";

/** キーを押す前の本文と選択。 */
type Scene = {
  /** 本文。 */
  readonly doc: string;
  /** 選択の始まり。 */
  readonly anchor: number;
  /** 選択の終わり。 */
  readonly head?: number;
};

const pressed = (command: StateCommand, scene: Scene): EditorState => {
  const states: EditorState[] = [];

  command({
    state: EditorState.create({
      doc: scene.doc,
      extensions: [markdownLanguage.extension, indentKeys],
      selection: { anchor: scene.anchor, head: scene.head ?? scene.anchor },
    }),
    dispatch: (transaction) => {
      states.push(transaction.state);
    },
  });

  return states[0] ?? EditorState.create({ doc: scene.doc });
};

const tabbed = (scene: Scene): string =>
  pressed(indentWithTab, scene).sliceDoc();

const untabbed = (scene: Scene): string =>
  pressed(outdentWithTab, scene).sliceDoc();

describe("箇条書きの外の Tab", () => {
  test("カーソルの位置に、次の4桁の区切りまでの空白を入れ、カーソルを、入れた空白の後ろに置くこと", () => {
    const state = pressed(indentWithTab, { doc: "ab", anchor: 1 });

    expect(state.sliceDoc()).toBe("a   b");
    expect(state.selection.main.head).toBe(4);
    expect(tabbed({ doc: "ab", anchor: 0 })).toBe("    ab");
  });

  test("範囲を選んでいるときは、選んだ行の初めに、空白を4つ足すこと", () => {
    expect(tabbed({ doc: "a\nb\nc", anchor: 0, head: 3 })).toBe(
      "    a\n    b\nc",
    );
  });

  test("箇条書きの中のコードブロックでは、項目を動かさずに、空白を入れること", () => {
    expect(tabbed({ doc: "- a\n- b\n  ```\n  x\n  ```", anchor: 14 })).toBe(
      "- a\n- b\n  ```\n      x\n  ```",
    );
  });
});

describe("箇条書きの外の Shift+Tab", () => {
  test("選択範囲にある行の行頭の空白を、4つまで減らすこと", () => {
    expect(untabbed({ doc: "    a\n      b\nc", anchor: 0, head: 12 })).toBe(
      "a\n  b\nc",
    );
  });
});

describe("箇条書きの中の Tab と Shift+Tab", () => {
  test("空白を入れずに、項目を深くし、浅くすること", () => {
    expect(tabbed({ doc: "- a\n- b", anchor: 7 })).toBe("- a\n  - b");
    expect(untabbed({ doc: "- a\n  - b", anchor: 9 })).toBe("- a\n- b");
  });

  test("深くできない最初の項目では、空白も入れないこと", () => {
    expect(tabbed({ doc: "- a\n- b", anchor: 3 })).toBe("- a\n- b");
  });
});

describe("箇条書きを動かした後のコード", () => {
  test.each([
    "- p\n- target\n- a\n  - b\n2. Makefile\n\n       all:\n       \t@echo ok",
    " > - p\n > - target\n > - Makefile\n >\n >   ~~~make\n>   all:\n>   \t@echo ok\n >   ~~~",
  ])(
    "項目を動かしても、ほかの項目のコードブロックを変えないこと(%j)",
    (doc) => {
      expect(tabbed({ doc, anchor: doc.indexOf("target") })).toBe(
        doc.replace("- target", "  - target"),
      );
    },
  );

  test("引用の記号の位置が行ごとに違っても、項目を動かすときにコードの中身を保つこと", () => {
    const doc =
      " > - p\n > - Makefile\n >\n >   ~~~make\n>   all:\n>   \t@echo ok\n >   ~~~";

    const moved = tabbed({ doc, anchor: doc.indexOf("Makefile") });
    expect(moved).toBe(
      " > - p\n >   - Makefile\n >\n >     ~~~make\n>     all:\n>     \t@echo ok\n >     ~~~",
    );
    expect(untabbed({ doc: moved, anchor: moved.indexOf("Makefile") })).toBe(
      doc,
    );
  });

  test("項目の中で行をまたぐインラインコードのタブ文字を保つこと", () => {
    const doc = "- first\n- a `x\n  \ty`";
    expect(tabbed({ doc, anchor: doc.indexOf("a `") })).toBe(
      "- first\n  - a `x\n    \ty`",
    );
  });
});
