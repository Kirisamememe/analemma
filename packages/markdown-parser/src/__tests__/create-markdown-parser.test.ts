import { expect, test } from "bun:test";

import { createMarkdownParser } from "../create-markdown-parser";
import type { DirectiveSyntax } from "../directives/directive-definition";
import { UNKNOWN_DIRECTIVE } from "../markdown-issue";

const image: DirectiveSyntax = { name: "image" };

test("解析した本文が、本文の文字列と構文木と誤りを持つこと", () => {
  const source = "# 見出し\n\n本文";
  const document = createMarkdownParser().parse(source);

  expect(document.source).toBe(source);
  expect(document.tree.children.map((node) => node.type)).toEqual([
    "heading",
    "paragraph",
  ]);
  expect(document.issues).toEqual([]);
});

test("構文の定義を渡した directive だけを、使える directive として扱うこと", () => {
  const { issues, tree } = createMarkdownParser({
    directives: [image],
  }).parse("::image{#a}\n\n::video{#v}");

  expect(tree.children.map((node) => node.type)).toEqual([
    "leafDirective",
    "paragraph",
  ]);
  expect(issues.map(({ code, values }) => [code, values])).toEqual([
    [UNKNOWN_DIRECTIVE, { name: "video" }],
  ]);
});

test("構文の定義を渡さなければ、どの directive も誤りにすること", () => {
  const { issues } = createMarkdownParser().parse("::image{#a}");

  expect(issues.map(({ code }) => code)).toEqual([UNKNOWN_DIRECTIVE]);
});

test("構文木を JSON にして、元に戻せること", () => {
  const { tree } = createMarkdownParser({ directives: [image] }).parse(
    "# 見出し\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n::image[説明]{#a}\n\n:::note\n中\n:::",
  );

  expect(JSON.parse(JSON.stringify(tree))).toEqual(tree);
});

test("同じ名前の directive を2つ渡すと、throw すること", () => {
  expect(() => createMarkdownParser({ directives: [image, image] })).toThrow(
    "image",
  );
});

test("別の設定で解析した本文の、定義に無い directive を、解析のときと同じように、書いた文字に戻して誤りにすること", () => {
  const source = "前\n\n::image{#a}";
  const document = createMarkdownParser({ directives: [image] }).parse(source);
  const parser = createMarkdownParser();
  const rechecked = parser.recheck(document);

  expect(rechecked).toEqual(parser.parse(source));
  expect(rechecked.issues).toEqual([
    {
      code: UNKNOWN_DIRECTIVE,
      start: source.indexOf("::image"),
      end: source.length,
      values: { name: "image" },
    },
  ]);
});

test("別の設定で解析した本文の、どこからも参照されていない脚注の中の、定義に無い directive も、誤りにすること", () => {
  const document = createMarkdownParser({ directives: [image] }).parse(
    "本文\n\n[^a]: 脚注\n\n    ::image{#a}",
  );

  expect(
    createMarkdownParser()
      .recheck(document)
      .issues.map(({ code, values }) => [code, values]),
  ).toEqual([[UNKNOWN_DIRECTIVE, { name: "image" }]]);
});

test("別の設定で解析した本文の誤りより前に、新しい誤りが見つかっても、誤りを本文の順に並べること", () => {
  const source = "::image{#a}\n\n::video{#v}";
  const document = createMarkdownParser({ directives: [image] }).parse(source);
  const parser = createMarkdownParser();
  const rechecked = parser.recheck(document);

  expect(rechecked).toEqual(parser.parse(source));
  expect(rechecked.issues.map(({ values }) => values)).toEqual([
    { name: "image" },
    { name: "video" },
  ]);
});

test("同じ設定で解析した本文の誤りを、2回数えないこと", () => {
  const parser = createMarkdownParser({ directives: [image] });
  const document = parser.parse("::video{#v}");

  expect(parser.recheck(document)).toEqual(document);
});

test("別の設定で解析した本文の、自分の定義では構文に誤りのある directive も、書いた文字に戻して誤りにすること", () => {
  const source = "::image[説明]";

  const strict: DirectiveSyntax = {
    ...image,
    check: ({ attributes }) =>
      attributes["id"] === undefined ? [{ code: "missing-id" }] : [],
  };

  const document = createMarkdownParser({ directives: [image] }).parse(source);
  const parser = createMarkdownParser({ directives: [strict] });
  const rechecked = parser.recheck(document);

  expect(rechecked.tree.children.map((node) => node.type)).toEqual([
    "paragraph",
  ]);
  expect(rechecked.issues.map(({ code }) => code)).toEqual(["missing-id"]);
  expect(rechecked).toEqual(parser.parse(source));
});
