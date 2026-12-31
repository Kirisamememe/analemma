import { EditorState } from "@codemirror/state";
import { TreeCursor } from "@lezer/common";
import { describe, expect, spyOn, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { wysiwygLooks } from "../../wysiwyg-looks";
import { planLooks } from "../plan-looks";

const numbersAt = (
  state: EditorState,
  [first, last = first]: readonly [number, number?],
): number[] =>
  planLooks({
    state,
    focused: true,
    ranges: [{ from: state.doc.line(first).from, to: state.doc.line(last).to }],
    definitions: { links: new Set(), footnotes: new Set() },
    drawings: [],
  }).flatMap((look) =>
    look.kind === "widget" && look.widget.type === "number"
      ? [look.widget.number]
      : [],
  );

const navigation = (run: () => void): number => {
  const next = spyOn(TreeCursor.prototype, "nextSibling");
  const prev = spyOn(TreeCursor.prototype, "prevSibling");

  try {
    run();

    return next.mock.calls.length + prev.mock.calls.length;
  } finally {
    next.mockRestore();
    prev.mockRestore();
  }
};

describe("箇条書きの表示番号", () => {
  test("先頭の行を編集するときは、画面外の項目を数えないこと", () => {
    const state = EditorState.create({
      doc: Array.from({ length: 300 }, () => "1. 項目").join("\n"),
      extensions: [markdownLanguage.extension],
    });

    expect(
      navigation(() => {
        expect(numbersAt(state, [1])).toEqual([]);
      }),
    ).toBeLessThan(50);

    const moved = state.update({
      selection: { anchor: state.doc.line(2).to },
    }).state;

    expect(
      navigation(() => {
        expect(numbersAt(moved, [1])).toEqual([1]);
      }),
    ).toBeLessThan(50);
  });

  test("末尾近くでカーソルを移したときは、同じ構文木で付けた番号を使うこと", () => {
    const state = EditorState.create({
      doc: Array.from({ length: 300 }, () => "1. 項目").join("\n"),
      extensions: [markdownLanguage.extension],
    });

    expect(numbersAt(state, [280, 282])).toEqual([280, 281, 282]);

    const moved = state.update({
      selection: { anchor: state.doc.line(281).to },
    }).state;

    expect(
      navigation(() => {
        expect(numbersAt(moved, [280, 282])).toEqual([280, 282]);
      }),
    ).toBeLessThan(100);
  });

  test("画面外の引用の記号と子の項目は数えず、前の項目が増えたら番号が変わること", () => {
    const state = EditorState.create({
      doc: "> 8. 親\n>    1. 子\n>    1. 次の子\n> 1. 次\n> 1. 終わり",
      extensions: [markdownLanguage.extension],
    });

    expect(numbersAt(state, [5])).toEqual([10]);
    const at = state.doc.line(4).from;

    const changed = state.update({
      changes: { from: at, insert: "> 1. 追加\n" },
    }).state;

    expect(numbersAt(changed, [6])).toEqual([11]);
  });

  test("長いリストの末尾で文字を入力し続けても、表示する番号を先頭から数え直さないこと", () => {
    let state = EditorState.create({
      doc: Array.from({ length: 300 }, () => "1. 項目").join("\n"),
      extensions: [markdownLanguage.extension, wysiwygLooks()],
    });
    const expected = Array.from({ length: 8 }, (_, index) => 293 + index);
    expect(numbersAt(state, [293, 300])).toEqual(expected);

    for (const line of [300, 300, 300, 297, 293]) {
      const at = state.doc.line(line).to;

      const changed = state.update({
        changes: { from: at, insert: "字" },
        selection: { anchor: at + 1 },
      }).state;

      expect(
        navigation(() => {
          expect(numbersAt(changed, [293, 300])).toEqual(
            expected.filter((number) => number !== line),
          );
        }),
      ).toBeLessThan(150);
      state = changed;
    }
  });

  test("前の項目を入れ子にしたとき、開始番号を変えたとき、リストを分けたときに、表示する番号が変わること", () => {
    let state = EditorState.create({
      doc: "1. A\n1. B\n1. C\n1. D",
      extensions: [markdownLanguage.extension, wysiwygLooks()],
    });
    expect(numbersAt(state, [4])).toEqual([4]);
    state = state.update({
      changes: { from: state.doc.line(2).from, insert: "   " },
    }).state;
    expect(numbersAt(state, [4])).toEqual([3]);
    state = state.update({ changes: { from: 0, to: 1, insert: "8" } }).state;
    expect(numbersAt(state, [4])).toEqual([10]);
    state = state.update({
      changes: { from: state.doc.line(3).from, insert: "\n区切り\n\n" },
    }).state;
    expect(numbersAt(state, [7])).toEqual([2]);
  });
});
