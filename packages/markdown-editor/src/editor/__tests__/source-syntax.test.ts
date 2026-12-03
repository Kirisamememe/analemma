import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import type { Span } from "../../wysiwyg/looks/planning";
import { markdownLanguage } from "../markdown-language";
import { sourceMarks } from "../source-syntax";

const open = (doc: string): EditorState =>
  EditorState.create({ doc, extensions: [markdownLanguage.extension] });

const colors = (state: EditorState, range?: Span): string[] =>
  sourceMarks(state, [range ?? { from: 0, to: state.doc.length }]).map(
    ({ name, from, to }) => `${name} ${state.sliceDoc(from, to)}`,
  );

describe("ソースエディタでの Markdown の色分け", () => {
  test("見出しと引用の中でも、強調と箇条書きの記号を区別すること", () => {
    const state = open("## **岬**へ\n\n> 1. *朝*\n\n- [x] 夕方");
    expect(colors(state).toSorted()).toEqual(
      [
        "mde-syntax-heading ## **岬**へ",
        "mde-syntax-mark ##",
        "mde-syntax-emphasis **岬**",
        "mde-syntax-mark **",
        "mde-syntax-mark **",
        "mde-syntax-quote > 1. *朝*",
        "mde-syntax-mark >",
        "mde-syntax-mark 1.",
        "mde-syntax-emphasis *朝*",
        "mde-syntax-mark *",
        "mde-syntax-mark *",
        "mde-syntax-mark -",
        "mde-syntax-mark [x]",
      ].toSorted(),
    );
  });

  test("リンクの文字と行き先、本文に直接書いた URL を区別すること", () => {
    const state = open("[地図](/map) と https://example.com#top");
    expect(colors(state).toSorted()).toEqual(
      [
        "mde-syntax-link [地図](/map)",
        "mde-syntax-mark [",
        "mde-syntax-mark ]",
        "mde-syntax-mark (",
        "mde-syntax-mark )",
        "mde-syntax-url /map",
        "mde-syntax-url https://example.com#top",
      ].toSorted(),
    );
  });

  test("directive の角括弧の中は、本文と同じように色分けすること", () => {
    const state = open("::image[朝の**海**]{#coast}");
    expect(colors(state).toSorted()).toEqual(
      [
        "mde-syntax-mark ::",
        "mde-syntax-directive image",
        "mde-syntax-mark [",
        "mde-syntax-emphasis **海**",
        "mde-syntax-mark **",
        "mde-syntax-mark **",
        "mde-syntax-mark ]",
        "mde-syntax-url {#coast}",
      ].toSorted(),
    );
  });

  test("行内のコードとフェンスに色を付け、中の記法を読み直さないこと", () => {
    const state = open("`**海**`\n\n~~~md\n# 見出し\n::image{#a}\n~~~");
    expect(colors(state).toSorted()).toEqual(
      [
        "mde-syntax-code `**海**`",
        "mde-syntax-mark `",
        "mde-syntax-mark `",
        "mde-syntax-mark ~~~",
        "mde-syntax-code md",
        "mde-syntax-mark ~~~",
      ].toSorted(),
    );
  });

  test("強調を閉じると色が付き、記号を消すと本文の色に戻ること", () => {
    const before = open("朝に**出発");
    expect(colors(before)).toEqual([]);

    const after = before.update({
      changes: { from: before.doc.length, insert: "**" },
    }).state;

    expect(colors(after)).toContain("mde-syntax-emphasis **出発**");

    const removed = after.update({
      changes: { from: before.doc.length, to: after.doc.length },
    }).state;

    expect(colors(removed)).toEqual([]);
  });

  test("表示範囲の外で始まった引用でも、範囲の内側だけに色を付けること", () => {
    const state = open("> 一行目\n> 二行目\n> 三行目");
    const line = state.doc.line(2);
    expect(colors(state, line).toSorted()).toEqual([
      "mde-syntax-mark >",
      "mde-syntax-quote > 二行目",
    ]);
  });
});
