import type {
  BlockParser,
  LeafBlockParser,
  MarkdownConfig,
} from "@lezer/markdown";

const UNDERLINE = /^(?:-+|=+)[\t ]*$/v;

const hasReadTable = (parser: LeafBlockParser): boolean =>
  "rows" in parser && Array.isArray(parser.rows);

/** 表の直後にある下線だけの行を、表の続きとして読まずに、そこで表を終わらせる拡張。 */
export const tableBoundary: MarkdownConfig = {
  parseBlock: [
    {
      name: "TableBoundary",
      endLeaf: (
        ...[, line, leaf]: Parameters<NonNullable<BlockParser["endLeaf"]>>
      ) =>
        UNDERLINE.test(line.text.slice(line.pos)) &&
        leaf.parsers.some((parser) => hasReadTable(parser)),
    },
  ],
};
