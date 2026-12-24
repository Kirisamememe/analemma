import { expect, test } from "bun:test";

import { createMarkdown, toHtml } from "@analemma/markdown-html";

import { toPreviewTree } from "../preview-tree";

const { parse, render } = createMarkdown();

const htmlOf = (source: string): string =>
  toHtml(toPreviewTree(render(parse(source)).tree));

test("本文の CSS が当たる要素で、本文の全体を包む", () => {
  expect(htmlOf("前\n\n後")).toBe(
    '<div class="markdown"><p>前</p>\n<p>後</p></div>',
  );
});

test("入れ子の中の、外へのリンクだけを別のタブで開くリンクにする", () => {
  expect(
    htmlOf('> [外](https://example.test/)\n\n[中](#a) <a name="a">名前</a>'),
  ).toBe(
    [
      '<div class="markdown"><blockquote>',
      '<p><a href="https://example.test/" rel="noreferrer" target="_blank">外</a></p>',
      "</blockquote>",
      '<p><a href="#user-content-a">中</a> <a name="user-content-a">名前</a></p></div>',
    ].join("\n"),
  );
});
