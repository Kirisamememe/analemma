import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import type { MarkdownIssue } from "@analemma/markdown-parser";

import { issueList, mapIssues, setIssues } from "../issue-list";

const issueAt = (start: number, end: number): MarkdownIssue => ({
  code: "image-not-found",
  start,
  end,
  values: { id: "abc" },
});

const stateOf = (doc: string, issues: readonly MarkdownIssue[]): EditorState =>
  EditorState.create({ doc, extensions: [issueList] }).update({
    effects: setIssues.of(issues),
  }).state;

const spansOf = (state: EditorState): string[] =>
  state
    .field(issueList)
    .map(({ end, start }) => `${String(start)}-${String(end)}`);

describe("誤りの一覧を持つ field", () => {
  test("誤りより前に打った文字の分だけ、誤りの位置を後ろへ移すこと", () => {
    const state = stateOf("前 ::image{#abc} 後", [issueAt(2, 15)]);

    expect(
      spansOf(state.update({ changes: { from: 0, insert: "あい" } }).state),
    ).toEqual(["4-17"]);
  });

  test("誤りの初めと終わりに打った文字は、誤りの範囲に入れないこと", () => {
    const state = stateOf("前 ::image{#abc} 後", [issueAt(2, 15)]);

    expect(
      spansOf(
        state.update({
          changes: [
            { from: 2, insert: "x" },
            { from: 15, insert: "y" },
          ],
        }).state,
      ),
    ).toEqual(["3-16"]);
  });

  test("誤りの中に打った文字は、誤りの範囲に入れること", () => {
    const state = stateOf("前 ::image{#abc} 後", [issueAt(2, 15)]);

    expect(
      spansOf(state.update({ changes: { from: 8, insert: "xx" } }).state),
    ).toEqual(["2-17"]);
  });

  test("誤りの範囲を消したら、範囲を、消した位置の空の範囲にすること", () => {
    const state = stateOf("前 ::image{#abc} 後", [issueAt(2, 15)]);

    expect(
      spansOf(state.update({ changes: { from: 1, to: 16 } }).state),
    ).toEqual(["1-1"]);
  });

  test("新しい一覧を受け取ったら、前の一覧を置き換えること", () => {
    const state = stateOf("本文", [issueAt(0, 1)]);

    expect(
      spansOf(state.update({ effects: setIssues.of([issueAt(1, 2)]) }).state),
    ).toEqual(["1-2"]);
  });

  test("本文が変わらなければ、同じ一覧を保つこと", () => {
    const issues = [issueAt(0, 1)];

    expect(
      mapIssues(issues, EditorState.create({ doc: "本文" }).update({}).changes),
    ).toBe(issues);
  });
});
