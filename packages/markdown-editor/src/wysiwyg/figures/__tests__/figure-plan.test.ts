import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { definitions } from "../../looks/definitions";
import {
  type DirectiveDrawing,
  directiveDrawings,
} from "../directive-drawings";
import { planFigures } from "../figure-blocks";

const PHOTO = {
  src: "https://example.com/photo.jpg",
  width: 1200,
  height: 800,
  alt: "写真",
};

const PICTURE: DirectiveDrawing = {
  name: "picture",
  figure: ({ attributes }) =>
    attributes["id"] === "abc" && Object.keys(attributes).length === 1
      ? PHOTO
      : undefined,
};

const figuresIn = (doc: string): string[] =>
  planFigures(
    EditorState.create({
      doc,
      extensions: [
        markdownLanguage.extension,
        definitions,
        directiveDrawings.init(() => [PICTURE]),
      ],
    }),
  ).map(
    ({ alt, from, height, src, to, width }) =>
      `${String(from)}-${String(to)} ${src} [${alt}] ${String(width)}x${String(height)}`,
  );

describe("directive の行の上に描く画像", () => {
  test("描き方を渡した名前の directive から、描き方が返した画像を読むこと", () => {
    expect(figuresIn("前\n\n::picture[題]{#abc}\n\n後")).toEqual([
      "3-21 https://example.com/photo.jpg [写真] 1200x800",
    ]);
    expect(figuresIn("::picture{id = abc}")).toHaveLength(1);
  });

  test("描き方が画像を返さない directive と、描き方を渡していない名前の directive は、読まないこと", () => {
    expect(
      figuresIn(
        "::picture{#none}\n\n::picture{#abc .wide}\n\n::picture\n\n::image{#abc}",
      ),
    ).toEqual([]);
  });

  test("引用や箇条書きの中の directive も、渡した描き方で描くこと", () => {
    expect(figuresIn("> ::picture{#abc}\n\n- ::picture{#abc}")).toEqual([
      "2-17 https://example.com/photo.jpg [写真] 1200x800",
      "21-36 https://example.com/photo.jpg [写真] 1200x800",
    ]);
    expect(figuresIn("> - ::picture{#none}")).toEqual([]);
  });

  test("長い本文の終わりにある directive も、読むこと", () => {
    expect(
      figuresIn(`${"本文の段落。\n\n".repeat(600)}::picture{#abc}`),
    ).toHaveLength(1);
  });
});

describe("画像だけの段落の上に描く画像", () => {
  test("画像の URL と alt を読み、幅と高さは持たないこと", () => {
    expect(figuresIn("![図](https://example.com/a.png)")).toEqual([
      "0-31 https://example.com/a.png [図] undefinedxundefined",
    ]);
  });

  test("画像の URL の文字参照をデコードし、alt には強調の内側の文字を使うこと", () => {
    const doc = "![**海**](<a&amp;b.jpg>)";
    expect(figuresIn(doc)).toEqual([
      `0-${String(doc.length)} a&b.jpg [海] undefinedxundefined`,
    ]);
  });

  test("alt の中に URL があっても、画像の URL を読むこと", () => {
    expect(
      figuresIn("![出典: https://example.com](https://example.org/a.png)"),
    ).toEqual([
      "0-53 https://example.org/a.png [出典: https://example.com] undefinedxundefined",
    ]);
  });

  test("タスクリストと行末に空白がある引用でも、画像だけの段落を描くこと", () => {
    const doc =
      "> - [ ] ![図](a.png)  \n> - [x] 文 ![図](b.png)\n\n> ![図](c.png)  ";

    const state = EditorState.create({
      doc,
      extensions: [markdownLanguage.extension, definitions, directiveDrawings],
    });

    expect(planFigures(state)).toMatchObject([
      { src: "a.png", context: ["quote", "indent"], offset: 8 },
      { src: "c.png", context: ["quote"], offset: 2 },
    ]);
  });

  test("画像の URL を書いていない記法は、読まないこと", () => {
    expect(
      figuresIn(
        "![参考: https://example.com]\n\n![参考: https://example.com][ref]",
      ),
    ).toEqual([]);
  });

  test("引用と箇条書きの中でも、画像だけの段落を描き、文の中の画像は元の記法で残すこと", () => {
    const doc = "> - 先頭 ![図](a.png)\n> - ![図](b.png)\n>   - ![絵](c.png)";

    const state = EditorState.create({
      doc,
      extensions: [markdownLanguage.extension, definitions, directiveDrawings],
    });

    expect(planFigures(state)).toMatchObject([
      { src: "b.png", alt: "図", context: ["quote", "bullet"], offset: 4 },
      {
        src: "c.png",
        alt: "絵",
        context: ["quote", "indent", "bullet"],
        offset: 6,
      },
    ]);
    expect(figuresIn("前 ![図](a.png)\n\n- `![図](b.png)`")).toEqual([]);
  });

  test("番号付きリストの中で画像を引用したとき、最初の画像だけに番号を付けること", () => {
    const doc = "3. > ![図](a.png)\n   >\n   > ![絵](b.png)";

    const state = EditorState.create({
      doc,
      extensions: [markdownLanguage.extension, definitions, directiveDrawings],
    });

    expect(planFigures(state)).toMatchObject([
      { src: "a.png", context: [3, "quote"] },
      { src: "b.png", context: ["indent", "quote"] },
    ]);
  });
});
