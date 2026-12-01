import { expect, test } from "bun:test";

import { createMarkdown, createMarkdownParser } from "../create-markdown";
import type { DirectiveDefinition } from "../directives/directive-definition";
import { toHtml } from "../html/to-html";
import { UNKNOWN_DIRECTIVE } from "../markdown-issue";

const image: DirectiveDefinition = {
  name: "image",
  resolve: () => ({
    render: () => [
      { type: "element", tagName: "img", properties: {}, children: [] },
    ],
  }),
};

test("解析した本文が、本文の文字列と構文木と誤りを持つこと", () => {
  const source = "# 見出し\n\n本文";
  const document = createMarkdown().parse(source);

  expect(document.source).toBe(source);
  expect(document.tree.children.map((node) => node.type)).toEqual([
    "heading",
    "paragraph",
  ]);
  expect(document.issues).toEqual([]);
});

test("定義を渡した directive だけを、使える directive として扱うこと", () => {
  const source = "::image{#a}\n\n::video{#v}";

  const { issues } = createMarkdown({ directives: [image] }).parse(source);

  expect(issues.map(({ code, values }) => [code, values])).toEqual([
    [UNKNOWN_DIRECTIVE, { name: "video" }],
  ]);
});

test("定義を渡さなければ、どの directive も誤りにすること", () => {
  const { issues } = createMarkdown().parse("::image{#a}");

  expect(issues.map(({ code }) => code)).toEqual([UNKNOWN_DIRECTIVE]);
});

test("構文木を JSON にして、元に戻せること", () => {
  const { tree } = createMarkdown({ directives: [image] }).parse(
    "# 見出し\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n::image[説明]{#a}\n\n:::note\n中\n:::",
  );

  expect(JSON.parse(JSON.stringify(tree))).toEqual(tree);
});

test("書き方だけを渡して、解析だけをする解析器を作れること", () => {
  const { issues, tree } = createMarkdownParser({
    directives: [{ name: "image" }],
  }).parse("::image{#a}\n\n::video{#v}");

  expect(tree.children.map((node) => node.type)).toEqual([
    "leafDirective",
    "paragraph",
  ]);
  expect(issues.map(({ values }) => values)).toEqual([{ name: "video" }]);
});

test("同じ名前の directive を2つ渡すと、例外を投げること", () => {
  expect(() => createMarkdown({ directives: [image, image] })).toThrow("image");
  expect(() =>
    createMarkdownParser({ directives: [{ name: "image" }, image] }),
  ).toThrow("image");
});

test("別の設定で解析した本文の、定義に無い directive を、何も置かずに誤りにすること", () => {
  const source = "前\n\n::image{#a}";
  const document = createMarkdownParser({ directives: [image] }).parse(source);
  const { issues, tree } = createMarkdown().render(document);

  expect(toHtml(tree)).toBe("<p>前</p>");
  expect(issues).toEqual([
    {
      code: UNKNOWN_DIRECTIVE,
      start: source.indexOf("::image"),
      end: source.length,
      values: { name: "image" },
    },
  ]);
});
