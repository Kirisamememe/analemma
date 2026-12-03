import { describe, expect, test } from "bun:test";

import { markdownSizes as sizes } from "@analemma/markdown-theme";

import { plannedFor } from "../../../testing/look-scenes";

describe("引用と箇条書きの行", () => {
  test.each([
    { start: "> ", next: "> ", quotes: 1, items: 0 },
    { start: "- > ", next: "  > ", quotes: 1, items: 1 },
    { start: "- > > ", next: "  > > ", quotes: 2, items: 1 },
    { start: "> - ", next: ">   ", quotes: 1, items: 1 },
    { start: "1. > ", next: "   > ", quotes: 1, items: 1 },
  ])(
    "段落からコード、水平線、表まで同じ位置に引用の線を引くこと(%j)",
    ({ start, next, quotes, items }) => {
      const doc = [
        start + "本文",
        ...["", "# 題", "~~~", "code", "~~~", "***", "| a |", "| - |"].map(
          (text) => next + text,
        ),
      ].join("\n");

      const lines = plannedFor({ doc, cursor: doc.indexOf("a") }).flatMap(
        (look) =>
          look.kind === "line" && look.name.includes("mde-quote")
            ? [look.style]
            : [],
      );

      expect(lines).toHaveLength(doc.split("\n").length);
      expect(new Set(lines).size).toBe(1);
      expect(lines[0]?.match(/linear-gradient/gv)).toHaveLength(quotes);
      expect(lines[0]).toContain(
        `--mde-block-inset: calc(${String(quotes)} * ${sizes.quoteIndent} + ${String(items)} * ${sizes.listIndent})`,
      );
    },
  );

  test.each(["- | a |\n  | - |\n  | b |", "- ~~~\n  code\n  ~~~"])(
    "記法を出す行でも、表の枠とコードの背景に同じ字下げを使うこと(%j)",
    (doc) => {
      const lines = plannedFor({
        doc,
        cursor: doc.lastIndexOf("\n") + 2,
      }).flatMap((look) =>
        look.kind === "line" &&
        (look.style?.includes("--mde-block-inset") ?? false)
          ? [look.style]
          : [],
      );

      expect(lines).toHaveLength(3);
      expect(new Set(lines).size).toBe(1);
    },
  );
});
