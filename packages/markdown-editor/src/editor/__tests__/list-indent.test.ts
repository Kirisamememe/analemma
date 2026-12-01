import { EditorState, type StateCommand } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { indentListItem, outdentListItem } from "../list-indent";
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

/** キーを押した結果。 */
type Outcome = {
  /** キーを受け取ったか。 */
  readonly handled: boolean;
  /** 押した後の本文。 */
  readonly doc: string;
  /** 押した後のカーソルの位置。 */
  readonly cursor: number;
};

const pressed = (command: StateCommand, scene: Scene): Outcome => {
  const states: EditorState[] = [
    EditorState.create({
      doc: scene.doc,
      extensions: [markdownLanguage.extension],
      selection: { anchor: scene.anchor, head: scene.head ?? scene.anchor },
    }),
  ];

  const handled = command({
    state: states[0] ?? EditorState.create({}),
    dispatch: (transaction) => {
      states.push(transaction.state);
    },
  });

  const state = states.at(-1) ?? EditorState.create({});

  return {
    handled,
    doc: state.sliceDoc(),
    cursor: state.selection.main.head,
  };
};

const indented = (scene: Scene): string => pressed(indentListItem, scene).doc;

const outdented = (scene: Scene): string => pressed(outdentListItem, scene).doc;

describe("箇条書きの項目を深くする", () => {
  test("前の項目の、中身が始まる位置まで、字下げすること", () => {
    expect(indented({ doc: "- a\n- b", anchor: 7 })).toBe("- a\n  - b");
    expect(indented({ doc: "1. a\n2. b", anchor: 9 })).toBe("1. a\n   2. b");
    expect(indented({ doc: "10. a\n11. b", anchor: 11 })).toBe(
      "10. a\n    11. b",
    );
    expect(indented({ doc: "-   a\n- b", anchor: 9 })).toBe("-   a\n    - b");
    expect(indented({ doc: "- [ ] a\n- [ ] b", anchor: 15 })).toBe(
      "- [ ] a\n  - [ ] b",
    );
  });

  test("中身の無い項目も、字下げし、カーソルを、記号の後ろに保つこと", () => {
    expect(pressed(indentListItem, { doc: "- a\n- ", anchor: 6 })).toEqual({
      handled: true,
      doc: "- a\n  - ",
      cursor: 8,
    });
  });

  test("前の項目に中身が無ければ、記号の幅と空白1つの分だけ、字下げすること", () => {
    expect(indented({ doc: "-\n- b", anchor: 5 })).toBe("-\n  - b");
  });

  test("項目の中の続きの行と、入れ子の項目を、一緒に動かし、空行は変えないこと", () => {
    expect(
      indented({ doc: "- a\n- b\n  続き\n\n  段落\n  - c\n- d", anchor: 5 }),
    ).toBe("- a\n  - b\n    続き\n\n    段落\n    - c\n- d");
  });

  test("カーソルが、項目の続きの行にあっても、その項目を動かすこと", () => {
    expect(indented({ doc: "- a\n- b\n  続き", anchor: 12 })).toBe(
      "- a\n  - b\n    続き",
    );
  });

  test("字下げの足りない続きの行は、動かさないこと", () => {
    expect(indented({ doc: "- a\n- b\n続き", anchor: 5 })).toBe(
      "- a\n  - b\n続き",
    );
  });

  test("引用の中の箇条書きは、引用の記号の後ろで、字下げすること", () => {
    expect(indented({ doc: "> - a\n> - b\n>   続き", anchor: 11 })).toBe(
      "> - a\n>   - b\n>     続き",
    );
  });

  test("最初の項目は、動かさず、キーは受け取ること", () => {
    expect(pressed(indentListItem, { doc: "- a\n- b", anchor: 3 })).toEqual({
      handled: true,
      doc: "- a\n- b",
      cursor: 3,
    });
  });

  test("続けて選んだ項目を、同じ深さに動かすこと", () => {
    expect(indented({ doc: "- a\n- b\n- c", anchor: 5, head: 11 })).toBe(
      "- a\n  - b\n  - c",
    );
  });

  test("項目と、その入れ子の項目を一緒に選んでも、入れ子の項目を、2回動かさないこと", () => {
    expect(indented({ doc: "- a\n- b\n  - c", anchor: 5, head: 13 })).toBe(
      "- a\n  - b\n    - c",
    );
  });

  test("選択が、次の行の初めで終わるときは、その行の項目を動かさないこと", () => {
    expect(indented({ doc: "- a\n- b\n- c", anchor: 4, head: 8 })).toBe(
      "- a\n  - b\n- c",
    );
  });

  test("箇条書きの外では、キーを受け取らないこと", () => {
    expect(pressed(indentListItem, { doc: "本文\n\n- a", anchor: 1 })).toEqual({
      handled: false,
      doc: "本文\n\n- a",
      cursor: 1,
    });
  });
});

describe("箇条書きの項目を浅くする", () => {
  test("親の項目の記号の位置まで、字下げを戻すこと", () => {
    expect(outdented({ doc: "- a\n  - b", anchor: 9 })).toBe("- a\n- b");
    expect(outdented({ doc: "1. a\n   - b", anchor: 11 })).toBe("1. a\n- b");
    expect(outdented({ doc: "- a\n\t- b", anchor: 8 })).toBe("- a\n- b");
  });

  test("項目の中の続きの行と、入れ子の項目を、一緒に動かすこと", () => {
    expect(
      outdented({ doc: "- a\n  - b\n    続き\n    - c\n  - d", anchor: 7 }),
    ).toBe("- a\n- b\n  続き\n  - c\n  - d");
  });

  test("引用の中の箇条書きは、引用の記号の後ろで、字下げを戻すこと", () => {
    expect(outdented({ doc: "> - a\n>   - b", anchor: 13 })).toBe(
      "> - a\n> - b",
    );
  });

  test("一番外の項目は、動かさず、キーは受け取ること", () => {
    expect(pressed(outdentListItem, { doc: "- a\n- b", anchor: 5 })).toEqual({
      handled: true,
      doc: "- a\n- b",
      cursor: 5,
    });
  });

  test("引用の中の、一番外の項目は、動かさないこと", () => {
    expect(outdented({ doc: "- a\n  > - b", anchor: 11 })).toBe("- a\n  > - b");
  });

  test("箇条書きの外では、キーを受け取らないこと", () => {
    expect(pressed(outdentListItem, { doc: "本文", anchor: 1 }).handled).toBe(
      false,
    );
  });
});

describe("長い本文の箇条書き", () => {
  test("長い本文の終わりにある項目も、中の行と一緒に動かすこと", () => {
    const head = "本文の段落。\n\n".repeat(600);

    expect(
      indented({
        doc: `${head}- a\n- b\n  続き`,
        anchor: head.length + 5,
      }),
    ).toBe(`${head}- a\n  - b\n    続き`);
  });
});
