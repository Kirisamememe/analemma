import { EditorState, type StateCommand } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "@analemma/markdown-parser";

import { markdownLanguage } from "../../markdown-language";
import { indentListItem, outdentListItem } from "../list-indent";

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

/** 公開サイトと同じ解析器の構文木のノードの、テストで見る部分。 */
type Outline = {
  /** ノードの名前。 */
  readonly type: string;
  /** 中のノード。 */
  readonly children?: readonly Outline[];
};

const parser = createMarkdownParser({ directives: [{ name: "image" }] });

const published = (doc: string): readonly Outline[] =>
  parser.parse(doc).tree.children;

const depthOf = (node: Outline): number => {
  const inner = Math.max(
    0,
    ...(node.children ?? []).map((child) => depthOf(child)),
  );

  return node.type === "list" ? inner + 1 : inner;
};

const itemsIn = (node: Outline): number =>
  (node.type === "listItem" ? 1 : 0) +
  (node.children ?? []).reduce((sum, child) => sum + itemsIn(child), 0);

const itemCount = (doc: string): number =>
  published(doc).reduce((sum, node) => sum + itemsIn(node), 0);

const listDepth = (doc: string): number =>
  Math.max(0, ...published(doc).map((node) => depthOf(node)));

const pressed = (command: StateCommand, scene: Scene): Outcome => {
  const start = EditorState.create({
    doc: scene.doc,
    extensions: [markdownLanguage.extension],
    selection: { anchor: scene.anchor, head: scene.head ?? scene.anchor },
  });

  const states: EditorState[] = [];

  const handled = command({
    state: start,
    dispatch: (transaction) => {
      states.push(transaction.state);
    },
  });

  const state = states.at(-1) ?? start;

  return {
    handled,
    doc: state.sliceDoc(),
    cursor: state.selection.main.head,
  };
};

const indented = (scene: Scene): string => pressed(indentListItem, scene).doc;

const outdented = (scene: Scene): string => pressed(outdentListItem, scene).doc;

test("A だけを浅くすると、空行の後ろの B は元の番号と字下げで独立したリストになること", () => {
  const doc = "  - p\n    1. A\n\n    2. B";
  const after = pressed(outdentListItem, { doc, anchor: doc.indexOf("A") });

  expect(after.doc).toBe("  - p\n  1. A\n\n    2. B");
  expect(published(after.doc)).toMatchObject([
    { type: "list", ordered: false },
    { type: "list", ordered: true, start: 1, children: [{ type: "listItem" }] },
    { type: "list", ordered: true, start: 2, children: [{ type: "listItem" }] },
  ]);
});

describe("箇条書きの項目を深くする", () => {
  test("前の項目の、中身が始まる位置まで、字下げすること", () => {
    expect(indented({ doc: "- a\n- b", anchor: 7 })).toBe("- a\n  - b");
    expect(indented({ doc: "1. a\n1. b", anchor: 9 })).toBe("1. a\n   1. b");
    expect(indented({ doc: "10. a\n1. b", anchor: 10 })).toBe(
      "10. a\n    1. b",
    );
    expect(indented({ doc: "-   a\n- b", anchor: 9 })).toBe("-   a\n    - b");
    expect(indented({ doc: "- [ ] a\n- [ ] b", anchor: 15 })).toBe(
      "- [ ] a\n  - [ ] b",
    );
  });

  test("番号付きの項目が、新しい入れ子の箇条書きの最初の項目になるときは、番号を 1 にすること", () => {
    expect(indented({ doc: "1. a\n2. b", anchor: 9 })).toBe("1. a\n   1. b");
    expect(indented({ doc: "9) a\n10) b\n    続き", anchor: 9 })).toBe(
      "9) a\n   1) b\n       続き",
    );
    expect(indented({ doc: "- a\n\n3. b\n4. c", anchor: 13 })).toBe(
      "- a\n\n3. b\n   1. c",
    );
  });

  test("空行で区切った字下げの段落の後ろでは、動かした項目の番号を保つこと", () => {
    const result = indented({ doc: "1. a\n\n       x\n\n2. b", anchor: 17 });
    expect(result).toBe("1. a\n\n       x\n\n   2. b");
    expect(itemCount(result)).toBe(2);
  });

  test("番号付きのタスクリストの項目も、番号を 1 にすること", () => {
    expect(indented({ doc: "1. [ ] a\n2. [ ] b", anchor: 17 })).toBe(
      "1. [ ] a\n   1. [ ] b",
    );
  });

  test("直前の行が、前の項目の段落でなければ、番号を変えないこと", () => {
    expect(
      [
        { doc: "1. a\n   1. x\n2. b", anchor: 17 },
        { doc: "1. a\n   - x\n2. b", anchor: 16 },
        { doc: "1. a\n\n2. b", anchor: 10 },
      ].map((scene) => indented(scene)),
    ).toEqual([
      "1. a\n   1. x\n   2. b",
      "1. a\n   - x\n   2. b",
      "1. a\n\n   2. b",
    ]);
  });

  test("番号を変えなかった項目も、公開サイトと同じ解析器が、箇条書きの項目として読むこと", () => {
    expect(
      [
        "1. a\n   1. x\n   2. b",
        "1. a\n   - x\n   2. b",
        "1. a\n\n   2. b",
      ].map((doc) => itemCount(doc)),
    ).toEqual([3, 3, 2]);
  });

  test("選択範囲に、動かせない最初の項目が入っていても、次の項目の番号を 1 にすること", () => {
    expect(indented({ doc: "2. a\n3. b", anchor: 0, head: 9 })).toBe(
      "2. a\n   1. b",
    );
  });

  test("深くした項目が、直前の動かない項目の中に入らないときは、番号を変えないこと", () => {
    expect(
      indented({ doc: "- a\n1. x\n  2. y\n3. z", anchor: 4, head: 20 }),
    ).toBe("- a\n  1. x\n  2. y\n  3. z");
  });

  test("続けて選んだ番号付きの項目は、最初の項目だけ、番号を 1 にすること", () => {
    expect(indented({ doc: "1. a\n2. b\n3. c", anchor: 6, head: 14 })).toBe(
      "1. a\n   1. b\n   3. c",
    );
  });

  test("深くした番号付きの項目を、公開サイトと同じ解析器も、入れ子の箇条書きとして読むこと", () => {
    expect(listDepth(indented({ doc: "1. a\n2. b", anchor: 9 }))).toBe(2);
    expect(listDepth("1. a\n   2. b")).toBe(2);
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

  test("続けて選んだ項目を、選択の手前の項目の、中身が始まる位置にそろえること", () => {
    expect(
      [
        { doc: "9. a\n10. b\n11. c", anchor: 6, head: 16 },
        { doc: "-   a\n- b\n- c", anchor: 7, head: 13 },
      ].map((scene) => indented(scene)),
    ).toEqual(["9. a\n   1. b\n   11. c", "-   a\n    - b\n    - c"]);
  });

  test("書き方の違う箇条書きが続いていても、直前の項目の中に入れること", () => {
    expect(
      [
        { doc: "1. a\n- b", anchor: 8 },
        { doc: "- a\n1. b", anchor: 8 },
        { doc: "1. a\n- b\n- c", anchor: 6, head: 12 },
      ].map((scene) => indented(scene)),
    ).toEqual(["1. a\n   - b", "- a\n  1. b", "1. a\n   - b\n   - c"]);
  });

  test("記号だけの行の、次の行に中身がある項目の下では、記号の幅と空白1つの分だけ、字下げすること", () => {
    expect(indented({ doc: "-\n   a\n- b", anchor: 10 })).toBe(
      "-\n   a\n  - b",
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

  test("浅くした番号付きの項目そのものの番号は、変えないこと", () => {
    expect(
      [
        { doc: "- a\n  1. x\n  2. y", anchor: 17 },
        { doc: "1. a\n   1. x\n   2. y", anchor: 20 },
      ].map((scene) => outdented(scene)),
    ).toEqual(["- a\n  1. x\n2. y", "1. a\n   1. x\n2. y"]);
  });

  test("浅くした項目の後ろの、選んでいない項目の番号と字下げを保つこと", () => {
    const result = outdented({
      doc: "1. a\n   1. x\n   2. y\n   3. z",
      anchor: 9,
    });

    expect(result).toBe("1. a\n1. x\n   2. y\n   3. z");
    expect(itemCount(result)).toBe(4);
  });

  test("選んでいない項目が別の形式のリストの項目でも、番号と字下げを保つこと", () => {
    expect(outdented({ doc: "1. a\n   - x\n   2. b", anchor: 9 })).toBe(
      "1. a\n- x\n   2. b",
    );
  });

  test("タブで字下げした項目を浅くしても、次の番号とタブを保つこと", () => {
    expect(outdented({ doc: "- a\n\t1. x\n\t2. y", anchor: 8 })).toBe(
      "- a\n1. x\n\t2. y",
    );
  });

  test("浅くした項目の中に入らない、次の項目の番号は、変えないこと", () => {
    expect(outdented({ doc: "- a\n  1. x\n  2. y", anchor: 9 })).toBe(
      "- a\n1. x\n  2. y",
    );
    expect(itemCount("- a\n1. x\n  2. y")).toBe(3);
  });

  test("浅くした項目を、深くすると、元に戻ること", () => {
    expect(
      indented({
        doc: outdented({ doc: "1. a\n   - b", anchor: 11 }),
        anchor: 8,
      }),
    ).toBe("1. a\n   - b");
  });

  test("次の項目も一緒に浅くするときと、記号の箇条書きでは、次の項目を変えないこと", () => {
    expect(
      [
        { doc: "1. a\n   1. x\n   2. y", anchor: 9, head: 20 },
        { doc: "- a\n  - x\n  - y", anchor: 7 },
      ].map((scene) => outdented(scene)),
    ).toEqual(["1. a\n1. x\n2. y", "- a\n- x\n  - y"]);
  });

  test("浅くした番号付きの項目を、公開サイトと同じ解析器も、箇条書きの項目として読むこと", () => {
    expect(itemCount("- a\n  1. x\n2. y")).toBe(3);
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

describe("字下げのタブ文字", () => {
  test("ほかの項目の字下げを変えず、選んだ項目を動かすこと", () => {
    expect(indented({ doc: "- a\n\t- b\n- c", anchor: 10 })).toBe(
      "- a\n\t- b\n  - c",
    );
  });

  test("親をタブで、子を空白で字下げした項目を、1つだけ浅くすること", () => {
    expect(outdented({ doc: "- a\n\t- b\n      - c", anchor: 16 })).toBe(
      "- a\n\t- b\n    - c",
    );
  });

  test("空白で字下げした項目の中の、タブ文字で字下げした項目を、1つだけ浅くすること", () => {
    expect(outdented({ doc: "- a\n  - b\n\t- c", anchor: 13 })).toBe(
      "- a\n  - b\n  - c",
    );
    expect(outdented({ doc: "- a\n  1. x\n\t 1. y", anchor: 16 })).toBe(
      "- a\n  1. x\n  1. y",
    );
  });

  test("深くして、浅くすると、空白の字下げで、元の深さに戻ること", () => {
    const deeper = indented({ doc: "- a\n\t- b\n\t- c", anchor: 12 });

    expect(deeper).toBe("- a\n\t- b\n      - c");
    expect(outdented({ doc: deeper, anchor: deeper.length })).toBe(
      "- a\n\t- b\n    - c",
    );
  });

  test("項目が動かないときは、タブ文字も書き換えないこと", () => {
    expect(indented({ doc: "- a\n\t- b", anchor: 2 })).toBe("- a\n\t- b");
    expect(outdented({ doc: "- a\n\t- b", anchor: 2 })).toBe("- a\n\t- b");
  });

  test("記号と同じ行から始まるコードブロックを、項目と一緒に動かしても、コードブロックを保つこと", () => {
    expect(
      outdented({ doc: "- a\n  -\t```\n    x\n    ```\n- c", anchor: 7 }),
    ).toBe("- a\n- ```\n  x\n  ```\n- c");
    expect(indented({ doc: "- a\n-\t```\n\tx\n\t```", anchor: 5 })).toBe(
      "- a\n  -   ```\n      x\n      ```",
    );
  });

  test("深く字下げした段落も、項目と一緒に動かすこと", () => {
    expect(indented({ doc: "- 0\n- a\n\n\t\tx", anchor: 6 })).toBe(
      "- 0\n  - a\n\n          x",
    );
  });

  test("引用の中で、前の箇条書きの項目の中に入れても、前の箇条書きの字下げを保つこと", () => {
    expect(indented({ doc: "> - a\n> \t- b\n> 1. c", anchor: 18 })).toBe(
      "> - a\n> \t- b\n>   1. c",
    );
  });

  test("引用の記号の後ろをタブ文字にした箇条書きでも、項目を、1つだけ浅くすること", () => {
    expect(outdented({ doc: ">\t- a\n>\t  - b\n>\t- c", anchor: 12 })).toBe(
      ">\t- a\n>   - b\n>\t- c",
    );
    expect(outdented({ doc: ">\t>\t- a\n>\t>\t  - b", anchor: 17 })).toBe(
      ">\t>\t- a\n>   >   - b",
    );
  });

  test("引用の記号の後ろがタブ文字でも、コードブロックを持つ項目の中に、次の項目を入れること", () => {
    const doc = ">\t- a\n>\t  ~~~\n>\t  x\n>\t  ~~~\n>\t- b";
    const result = indented({ doc, anchor: doc.length });
    expect(result).toBe(">\t- a\n>\t  ~~~\n>\t  x\n>\t  ~~~\n>     - b");
    expect(listDepth(result)).toBe(2);
  });

  test("引用の中のコードブロックを、項目と一緒に動かしても、コードの中身を保つこと", () => {
    expect(
      indented({ doc: "- 0\n- a\n\n  >```\n  >\tx\n  >```", anchor: 6 }),
    ).toBe("- 0\n  - a\n\n    >```\n    > x\n    >```");
  });

  test("項目の中の、コードブロックの中身のタブ文字は、残すこと", () => {
    expect(
      indented({ doc: "- a\n- b\n\n  ```\n  \tx\n  ```", anchor: 6 }),
    ).toBe("- a\n  - b\n\n    ```\n    \tx\n    ```");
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
