import { expect, test } from "bun:test";

import { markdownSyntax } from "../../../syntax/markdown-syntax";
import { manuscriptOf } from "../../context";
import { readHtml } from "../verbatim";

test("先頭の BOM の次で HTML の文字と位置が始まること", () => {
  const source = manuscriptOf("\uFEFF<div>値</div>");
  const tree = markdownSyntax.parse(source.source);
  const html = tree.topNode.getChild("HTMLBlock");

  const definitions = {
    links: new Set<string>(),
    footnotes: new Set<string>(),
  };

  expect(
    html === null ? null : readHtml(html, { ...source, definitions }),
  ).toMatchObject({
    value: "<div>値</div>",
    position: { start: { offset: 1 } },
  });
});
