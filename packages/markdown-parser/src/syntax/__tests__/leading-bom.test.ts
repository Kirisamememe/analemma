import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "../../create-markdown-parser";
import { markdownSyntax } from "../markdown-syntax";

const parser = createMarkdownParser();

const withoutPositions = (source: string): unknown =>
  JSON.parse(
    JSON.stringify(parser.parse(source).tree, (key, value: unknown) =>
      key === "position" ? undefined : value,
    ),
  );

const rangesOf = (source: string): string[] => {
  const shift = Number(source.startsWith("\uFEFF"));
  const ranges: string[] = [];
  markdownSyntax.parse(source).iterate({
    enter: (node) => {
      if (node.name !== "Document") {
        ranges.push(`${node.name}:${node.from - shift}-${node.to - shift}`);
      }
    },
  });

  return ranges;
};

describe("原稿の先頭の BOM", () => {
  for (const [name, source] of [
    ["空の本文", ""],
    ["空行だけの本文", "\n"],
    ["3桁字下げしたフェンス", "   ~~~\n   中身🙂\n   ~~~"],
    ["4桁字下げしたフェンス", "\t~~~\n    本文🙂\n    ~~~\n# 続き"],
    ["タブの前に空白を置いた箇条書き", "  -\t~~~\n    q\n    ~~~"],
    ["引用の中のタブと入れ子の箇条書き", ">\t- 本文\n>\t  - 次🙂\n>\t    終"],
    ["後ろの行に書いた BOM", "~~~\n\uFEFF\t🙂\n~~~"],
  ] as const) {
    test(`${name}は、BOM の有無で構文木と mdast が一致し、位置が1文字ずれること`, () => {
      const marked = `\uFEFF${source}`;
      expect(markdownSyntax.parse(marked).length).toBe(marked.length);
      expect(rangesOf(marked)).toEqual(rangesOf(source));
      expect(withoutPositions(marked)).toEqual(withoutPositions(source));
    });
  }
});
