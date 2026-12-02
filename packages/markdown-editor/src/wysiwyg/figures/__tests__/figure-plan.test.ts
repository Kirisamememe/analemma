import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import type { MarkdownImage } from "@analemma/markdown";

import { markdownLanguage } from "../../../editor/markdown-language";
import { planFigures } from "../figure-blocks";
import { idIn } from "../figure-plan";
import { imageList } from "../image-list";

const PHOTO: MarkdownImage = {
  src: "https://example.com/photo.jpg",
  width: 1200,
  height: 800,
  alt: "写真",
};

const figuresIn = (doc: string): string[] =>
  planFigures(
    EditorState.create({
      doc,
      extensions: [
        markdownLanguage.extension,
        imageList.init(() => new Map([["abc", PHOTO]])),
      ],
    }),
  ).map(
    ({ alt, from, height, src, to, width }) =>
      `${String(from)}-${String(to)} ${src} [${alt}] ${String(width)}x${String(height)}`,
  );

describe("行の上に描く画像", () => {
  test("画像の directive から、一覧にある画像を、幅と高さと一緒に読むこと", () => {
    expect(figuresIn("前\n\n::image[題]{#abc}\n\n後")).toEqual([
      "3-19 https://example.com/photo.jpg [写真] 1200x800",
    ]);
    expect(figuresIn("::image{id=abc}")).toHaveLength(1);
  });

  test("一覧に無い ID と、画像でない directive は、読まないこと", () => {
    expect(figuresIn("::image{#none}\n\n::video{#abc}\n\n::image")).toEqual([]);
  });

  test("画像だけの段落から、URL と alt を読み、幅と高さは持たないこと", () => {
    expect(figuresIn("![図](https://example.com/a.png)")).toEqual([
      "0-31 https://example.com/a.png [図] undefinedxundefined",
    ]);
  });

  test("文の中の画像と、引用や箇条書きの中の画像は、読まないこと", () => {
    expect(
      figuresIn(
        "前 ![図](https://example.com/a.png)\n\n> ::image{#abc}\n\n- ![図](https://example.com/a.png)",
      ),
    ).toEqual([]);
  });

  test("長い本文の終わりにある画像も、読むこと", () => {
    expect(
      figuresIn(`${"本文の段落。\n\n".repeat(600)}::image{#abc}`),
    ).toHaveLength(1);
  });
});

describe("directive の属性の ID", () => {
  test("`#` で書いた ID と、`id=` で書いた ID を読むこと", () => {
    expect(
      ["{#abc}", '{id="a b"}', "{id='c'}", "{.wide #x}", "{id=y .wide}"].map(
        (attributes) => idIn(attributes),
      ),
    ).toEqual(["abc", "a b", "c", "x", "y"]);
  });

  test("ID を2つ書いたら、後ろの ID を読むこと", () => {
    expect(idIn("{#a #b}")).toBe("b");
  });

  test("ID の無い属性からは、読まないこと", () => {
    expect([idIn("{.wide}"), idIn("{}"), idIn("{width=3}")]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});
