import type { MarkdownConfig } from "@lezer/markdown";

const ORDERED_MARK = /^\d{1,9}[.\)](?:[\t ]|$)/v;

/** 引用や項目を抜けた行から再開する番号つきの箇条書きを読む拡張。 */
export const orderedListBoundary: MarkdownConfig = {
  parseBlock: [
    {
      name: "OrderedListBoundary",
      endLeaf: (context, line) =>
        "depth" in line &&
        typeof line.depth === "number" &&
        line.depth < context.depth &&
        ORDERED_MARK.test(line.text.slice(line.pos)),
    },
  ],
};
