import { undo } from "@codemirror/commands";
import { describe, expect, test } from "bun:test";

import { sceneOf, sceneState } from "../../../testing/editor-scene";
import { type LinkInput, linkInsertion } from "../link-insertion";

const inserted = (scene: string, link: LinkInput): string => {
  const state = sceneState(scene);

  return sceneOf(state.update(linkInsertion(state, link)).state);
};

describe("リンクの挿入", () => {
  test("選んだ範囲を、リンクに置き換え、後ろにカーソルを置く", () => {
    expect(inserted("a«b»c", { text: "b", url: "https://e.test" })).toBe(
      "a[b](https://e.test)‸c",
    );
  });

  test("文字が空なら、URL を文字にする", () => {
    expect(inserted("‸", { text: " ", url: "https://e.test" })).toBe(
      "[https://e.test](https://e.test)‸",
    );
  });

  test("リンクの文字にある角括弧と backslash を escape する", () => {
    expect(inserted("‸", { text: "a]b\\c", url: "u" })).toBe(
      `${String.raw`[a\]b\\c](u)`}‸`,
    );
  });

  test("空白や括弧を含む URL は、山括弧で囲む", () => {
    expect(inserted("‸", { text: "t", url: "a b(c)" })).toBe("[t](<a b(c)>)‸");
    expect(inserted("‸", { text: "t", url: "a<b>" })).toBe("[t](<a%3Cb%3E>)‸");
  });

  test("1回の取り消しで、元の本文に戻る", () => {
    const state = sceneState("a«b»c");

    const next = state.update(
      linkInsertion(state, { text: "b", url: "u" }),
    ).state;

    let undone = next;

    undo({
      state: next,
      dispatch: (transaction) => {
        undone = transaction.state;
      },
    });

    expect(undone.sliceDoc()).toBe("abc");
  });
});
