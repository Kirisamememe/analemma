import { describe, expect, test } from "bun:test";

import { markdownSyntax } from "../../markdown-syntax";

const namesIn = (source: string): string[] => {
  const names: string[] = [];

  markdownSyntax.parse(source).iterate({
    enter: ({ name }) => {
      names.push(name);
    },
  });

  return names;
};

describe("フェンスの字下げ", () => {
  for (const { container, start, prefix } of [
    { container: "本文", start: "", prefix: "" },
    { container: "引用", start: "", prefix: "> " },
    { container: "箇条書き", start: "- 項目\n\n", prefix: "  " },
    { container: "引用の中の箇条書き", start: "> - 項目\n>\n", prefix: ">   " },
  ]) {
    for (const marker of ["~~~", "```"]) {
      test(`${container}の中身から4桁字下げした ${marker} はフェンスを開かず、後ろの見出しを読むこと`, () => {
        const source = `${start}${prefix}    ${marker}\n${prefix}    一\n${prefix}    ${marker}\n${prefix}# 見出し`;
        const names = namesIn(source);
        expect(names).not.toContain("FencedCode");
        expect(names).toContain("ATXHeading1");
      });
      test(`${container}の中身から3桁字下げした ${marker} は開閉すること`, () => {
        const source = `${start}${prefix}   ${marker}\n${prefix}    ${marker}\n${prefix}中身\n${prefix}   ${marker}\n${prefix}# 見出し`;
        const marks: number[] = [];
        markdownSyntax.parse(source).iterate({
          enter: (node) => {
            if (node.name === "CodeMark") {
              marks.push(node.from);
            }
          },
        });
        expect(marks).toEqual([
          source.indexOf(marker),
          source.lastIndexOf(marker),
        ]);
        expect(namesIn(source)).toContain("ATXHeading1");
      });
    }
  }
});
