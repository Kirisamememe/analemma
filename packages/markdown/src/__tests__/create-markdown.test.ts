import { expect, test } from "bun:test";

import { createMarkdown } from "../create-markdown";
import { UNKNOWN_DIRECTIVE } from "../markdown-issue";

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

  const { issues } = createMarkdown({ directives: [{ name: "image" }] }).parse(
    source,
  );

  expect(issues.map(({ code, values }) => [code, values])).toEqual([
    [UNKNOWN_DIRECTIVE, { name: "video" }],
  ]);
});

test("定義を渡さなければ、どの directive も誤りにすること", () => {
  const { issues } = createMarkdown().parse("::image{#a}");

  expect(issues.map(({ code }) => code)).toEqual([UNKNOWN_DIRECTIVE]);
});

test("構文木を JSON にして、元に戻せること", () => {
  const { tree } = createMarkdown({ directives: [{ name: "image" }] }).parse(
    "# 見出し\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n::image[説明]{#a}\n\n:::note\n中\n:::",
  );

  expect(JSON.parse(JSON.stringify(tree))).toEqual(tree);
});
