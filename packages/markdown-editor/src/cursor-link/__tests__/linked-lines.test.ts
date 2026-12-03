import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { linkedLines, selectedLines, setLinkedLines } from "../linked-lines";

const DOC = "ab\ncd\n\nef";

const linesOf = (anchor: number, head = anchor): string =>
  (({ from, to }) => DOC.slice(from, to))(
    selectedLines(
      EditorState.create({ doc: DOC, selection: { anchor, head } }),
    ),
  );

const linked = (from: number, to: number): EditorState =>
  EditorState.create({ doc: DOC, extensions: [linkedLines] }).update({
    effects: setLinkedLines.of({ from, to }),
  }).state;

describe("もう片方で示す行", () => {
  test("カーソルだけなら、カーソルのある行にすること", () => {
    expect(linesOf(4)).toBe("cd");
    expect(linesOf(6)).toBe("");
  });

  test("範囲を選ぶと、触れているすべての行にすること", () => {
    expect(linesOf(1, 4)).toBe("ab\ncd");
    expect(linesOf(4, 1)).toBe("ab\ncd");
    expect(linesOf(0, DOC.length)).toBe(DOC);
  });

  test("行の初めで終わる選択では、その行を含めないこと", () => {
    expect(linesOf(0, 3)).toBe("ab");
    expect(linesOf(3, 0)).toBe("ab");
  });
});

describe("示している行の持ち方", () => {
  test("知らせるまでは、持たないこと", () => {
    expect(
      EditorState.create({ doc: DOC, extensions: [linkedLines] }).field(
        linkedLines,
      ),
    ).toBeUndefined();
  });

  test("知らせた行を持ち、やめる知らせで手放すこと", () => {
    const state = linked(3, 5);

    expect(state.field(linkedLines)).toEqual({ from: 3, to: 5 });

    expect(
      state
        .update({ effects: setLinkedLines.of(undefined) })
        .state.field(linkedLines),
    ).toBeUndefined();
  });

  test("本文が変わると、同じ行を指すように移ること", () => {
    expect(
      linked(3, 5)
        .update({ changes: { from: 0, insert: "xy\n" } })
        .state.field(linkedLines),
    ).toEqual({ from: 6, to: 8 });

    expect(
      linked(3, 5)
        .update({ changes: { from: 5, insert: "z" } })
        .state.field(linkedLines),
    ).toEqual({ from: 3, to: 6 });
  });
});
