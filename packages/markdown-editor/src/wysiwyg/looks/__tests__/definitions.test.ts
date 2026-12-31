import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { collectDefinitions, definitions } from "../definitions";
import { planLooks } from "../plan-looks";

const stateOf = (doc: string): EditorState =>
  EditorState.create({
    doc,
    extensions: [markdownLanguage.extension, definitions],
  });

const namesIn = (doc: string): Record<string, string[]> => {
  const { footnotes, links } = collectDefinitions(stateOf(doc));

  return { links: [...links], footnotes: [...footnotes] };
};

const drawnIn = (state: EditorState): string[] => {
  const doc = state.doc.toString();

  return planLooks({
    state,
    ranges: [{ from: 0, to: doc.length }],
    focused: false,
    definitions: state.field(definitions),
    drawings: [],
  }).map((look) =>
    look.kind === "line"
      ? look.kind
      : `${look.kind} ${doc.slice(look.from, look.to)}`,
  );
};

const drawnWith = (doc: string): string[] => drawnIn(stateOf(doc));

describe("定義の名前", () => {
  test("参照リンクの定義と、脚注の定義の名前を集めること", () => {
    expect(
      namesIn("本文\n\n[a]: https://example.com\n\n[^1]: 注\n\n[^注]: 注"),
    ).toEqual({ links: ["A"], footnotes: ["1", "注"] });
  });

  test("引用・箇条書き・脚注の定義の中に書いた定義も集めること", () => {
    expect(
      namesIn(
        "> [a]: https://example.com\n\n- [^1]: 注\n\n[^2]: [^3]: 注\n\n    [b]: https://example.com",
      ),
    ).toEqual({ links: ["A", "B"], footnotes: ["1", "2", "3"] });
  });

  test("コードブロックと段落の中の、定義に似た行は、集めないこと", () => {
    expect(
      namesIn("```\n[a]: https://example.com\n[^1]: 注\n```\n\n本文\n[b]: x"),
    ).toEqual({ links: [], footnotes: [] });
  });

  test("引用の中で、行をまたいで書いた名前から、引用の記号を除くこと", () => {
    expect(
      namesIn(
        "> [foo\n> bar]: https://example.com\n\n> > [a\n> > b]: https://example.com",
      ),
    ).toEqual({ links: ["FOO BAR", "A B"], footnotes: [] });
  });

  test("長い本文の終わりにある定義も、集めること", () => {
    const doc = `${"本文[ref]と脚注[^1]。\n\n".repeat(400)}[ref]: https://example.com\n\n[^1]: 注`;

    expect(namesIn(doc)).toEqual({ links: ["REF"], footnotes: ["1"] });
  });

  test("名前の大文字と小文字や、連続する空白の違いを除いて参照を描くこと", () => {
    expect(drawnWith("[Foo BAR]: /a\n[ß]: /b\n\n[foo   bar] [SS]")).toContain(
      "style foo   bar",
    );
    expect(drawnWith("[ß]: /b\n\n[SS]")).toContain("style SS");
  });
});

describe("定義の名前を持つ field", () => {
  test("エディタの状態を作った時から、長い本文の終わりにある定義の名前を持つこと", () => {
    const doc = `${"本文[ref]。\n\n".repeat(600)}[ref]: https://example.com`;

    expect([...stateOf(doc).field(definitions).links]).toEqual(["REF"]);
  });

  test("本文が変わったら、名前を集め直すこと", () => {
    const state = stateOf("本文[^1]");

    const next = state.update({
      changes: { from: state.doc.length, insert: "\n\n[^1]: 注" },
    }).state;

    expect([...state.field(definitions).footnotes]).toEqual([]);
    expect([...next.field(definitions).footnotes]).toEqual(["1"]);
  });

  test("本文が変わらなければ、同じ値を保つこと", () => {
    const state = stateOf("[^1]: 注");
    const next = state.update({ selection: { anchor: 2 } }).state;

    expect(next.field(definitions)).toBe(state.field(definitions));
  });
});

describe("field が持つ名前で決まる見た目", () => {
  test("名前を省いた `[文字][]` は、文字を名前として、定義があるときだけ描くこと", () => {
    expect(drawnWith("[a]: https://example.com\n[a][] と [b][]")).toEqual([
      "style a",
      "hide [",
      "hide ][]",
    ]);
  });
});

test("定義を追加して削除すると、リンクを描く範囲が内側の名前に移ってから外側に戻ること", () => {
  const source = "[仕様書 [PDF]](/a.pdf)";
  const state = stateOf(source);

  const defined = state.update({
    changes: { from: source.length, insert: "\n\n[PDF]: /pdf" },
  }).state;

  const removed = defined.update({
    changes: { from: source.length, to: defined.doc.length },
  }).state;

  expect(drawnIn(state)).toContain("style 仕様書 [PDF]");
  expect(drawnIn(defined)).toContain("style PDF");
  expect(drawnIn(defined)).not.toContain("style 仕様書 [PDF]");
  expect(drawnIn(removed)).toEqual(drawnIn(state));
});
