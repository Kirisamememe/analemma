import { expect, test } from "bun:test";

import { parseMarkdown } from "@/platform/markdown/parse-markdown";

test("Markdown の本文と画像の directive を構文木として返すこと", () => {
  const tree = parseMarkdown(
    "# 見出し\n\n本文\n\n::image{#019b0000-0000-7000-8000-000000000001}",
  );

  expect(tree.type).toBe("root");
  expect(tree.children?.map(({ type }) => type)).toEqual([
    "heading",
    "paragraph",
    "leafDirective",
  ]);
});
