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

  test("引用や箇条書きの中の directive は、読まないこと", () => {
    expect(figuresIn("> ::picture{#abc}\n\n- ::picture{#abc}")).toEqual([]);
  });

  test("長い本文の終わりにある directive も、読むこと", () => {
    expect(
      figuresIn(`${"本文の段落。\n\n".repeat(600)}::picture{#abc}`),
    ).toHaveLength(1);
  });
});

describe("画像だけの段落の上に描く画像", () => {
  test("行き先の URL と alt を読み、幅と高さは持たないこと", () => {
    expect(figuresIn("![図](https://example.com/a.png)")).toEqual([
      "0-31 https://example.com/a.png [図] undefinedxundefined",
    ]);
  });

  test("画像の URL の文字参照を解き、alt には強調の内側の文字を使うこと", () => {
    const doc = "![**海**](<a&amp;b.jpg>)";
    expect(figuresIn(doc)).toEqual([
      `0-${String(doc.length)} a&b.jpg [海] undefinedxundefined`,
    ]);
  });

  test("alt の中に URL があっても、行き先の URL を読むこと", () => {
    expect(
      figuresIn("![出典: https://example.com](https://example.org/a.png)"),
    ).toEqual([
      "0-53 https://example.org/a.png [出典: https://example.com] undefinedxundefined",
    ]);
  });

  test("行き先を書いていない画像の記法は、読まないこと", () => {
    expect(
      figuresIn(
        "![参考: https://example.com]\n\n![参考: https://example.com][ref]",
      ),
    ).toEqual([]);
  });

  test("文の中の画像と、引用や箇条書きの中の画像は、読まないこと", () => {
    expect(
      figuresIn(
        "前 ![図](https://example.com/a.png)\n\n> ![図](https://example.com/a.png)\n\n- ![図](https://example.com/a.png)",
      ),
    ).toEqual([]);
  });
});
