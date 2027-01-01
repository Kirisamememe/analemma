import { expect, test } from "bun:test";

import {
  createMarkdownParser,
  UNKNOWN_DIRECTIVE,
} from "@analemma/markdown-parser";

import { createMarkdown } from "../create-markdown";
import type { DirectiveDefinition } from "../directives/directive-definition";
import { toHtml } from "../to-html";

const image: DirectiveDefinition = {
  name: "image",
  resolve: () => ({
    render: () => [
      { type: "element", tagName: "img", properties: {}, children: [] },
    ],
  }),
};

test("定義を渡した directive だけを、使える directive として扱うこと", () => {
  const source = "::image{#a}\n\n::video{#v}";

  const { issues } = createMarkdown({ directives: [image] }).parse(source);

  expect(issues.map(({ code, values }) => [code, values])).toEqual([
    [UNKNOWN_DIRECTIVE, { name: "video" }],
  ]);
});

test("同じ名前の directive を2つ渡すと、throw すること", () => {
  expect(() => createMarkdown({ directives: [image, image] })).toThrow("image");
});

test("別の設定で解析した本文の、定義に無い directive を、解析のときと同じように、書いた文字に戻して誤りにすること", () => {
  const source = "前\n\n::image{#a}";
  const document = createMarkdownParser({ directives: [image] }).parse(source);
  const markdown = createMarkdown();

  expect(toHtml(markdown.render(document))).toBe(
    "<p>前</p>\n<p>::image{#a}</p>",
  );
  expect(markdown.findIssues(document)).toEqual([
    {
      code: UNKNOWN_DIRECTIVE,
      start: source.indexOf("::image"),
      end: source.length,
      values: { name: "image" },
    },
  ]);

  const own = markdown.parse(source);

  expect(markdown.render(own)).toEqual(markdown.render(document));
  expect(markdown.findIssues(own)).toEqual(markdown.findIssues(document));
});

test("別の設定で解析した本文の、どこからも参照されていない脚注の中の、定義に無い directive も、誤りにすること", () => {
  const document = createMarkdownParser({ directives: [image] }).parse(
    "本文\n\n[^a]: 脚注\n\n    ::image{#a}",
  );

  expect(
    createMarkdown()
      .findIssues(document)
      .map(({ code, values }) => [code, values]),
  ).toEqual([[UNKNOWN_DIRECTIVE, { name: "image" }]]);
});

test("同じ設定で解析した本文の誤りを、2回数えないこと", () => {
  const markdown = createMarkdown({ directives: [image] });

  expect(
    markdown.findIssues(markdown.parse("::video{#v}")).map(({ code }) => code),
  ).toEqual([UNKNOWN_DIRECTIVE]);
});

test("別の設定で解析した本文の、自分の定義では構文に誤りのある directive も、書いた文字に戻して誤りにすること", () => {
  const source = "::image[説明]";

  const strict: DirectiveDefinition = {
    ...image,
    check: ({ attributes }) =>
      attributes["id"] === undefined ? [{ code: "missing-id" }] : [],
  };

  const document = createMarkdownParser({
    directives: [{ name: "image" }],
  }).parse(source);

  const markdown = createMarkdown({ directives: [strict] });
  const tree = markdown.render(document);
  const issues = markdown.findIssues(document);

  expect(toHtml(tree)).toBe("<p>::image[説明]</p>");
  expect(issues.map(({ code }) => code)).toEqual(["missing-id"]);

  const own = markdown.parse(source);

  expect(markdown.render(own)).toEqual(tree);
  expect(markdown.findIssues(own)).toEqual(issues);
});
