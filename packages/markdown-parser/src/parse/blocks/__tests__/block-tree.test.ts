import { expect, test } from "bun:test";

import { markdownSyntax } from "../../../syntax/markdown-syntax";
import { manuscriptOf } from "../../context";
import { readBlocks } from "../read-blocks";

test("引用の中の番号つき項目を、段落と子の箇条書きを持つ mdast にすること", () => {
  const source = "> 2. 本文\n>    - 子";
  const manuscript = manuscriptOf(source);
  const root = markdownSyntax.parse(source).topNode;

  const tree = readBlocks(root, {
    ...manuscript,
    definitions: { links: new Set(), footnotes: new Set() },
  });

  expect(tree.children).toMatchObject([
    {
      type: "blockquote",
      children: [
        {
          type: "list",
          ordered: true,
          start: 2,
          children: [
            {
              type: "listItem",
              children: [
                {
                  type: "paragraph",
                  children: [{ type: "text", value: "本文" }],
                },
                {
                  type: "list",
                  ordered: false,
                  children: [
                    {
                      type: "listItem",
                      children: [
                        {
                          type: "paragraph",
                          children: [{ type: "text", value: "子" }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ]);
});
