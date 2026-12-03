import type { SyntaxNode } from "@lezer/common";

import { blockContext } from "../blocks/block-context";
import { quoteStyle } from "../blocks/quote-style";
import type { Look } from "../looks/look";
import { lineSpan, lineStarts, type Planning } from "../looks/planning";

/** 表の記法の、行の初めの位置。 */
type TableLines = {
  /** 見出しの行。 */
  readonly first: number;
  /** 区切りの行。 */
  readonly delimiter: number;
  /** 最後の行。 */
  readonly last: number;
};

const lineName = (from: number, lines: TableLines): string =>
  [
    "mde-table-source",
    ...(from === lines.first ? ["mde-table-source-first"] : []),
    ...(from === lines.delimiter ? ["mde-table-delimiter"] : []),
    ...(from === lines.last ? ["mde-table-source-last"] : []),
  ].join(" ");

/** 選択が触れている表の、元の記法の行に付ける見た目を作る。 */
export const tableLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const { doc } = planning.state;
  const first = doc.lineAt(node.from);
  const last = doc.lineAt(node.to);

  const context = blockContext(node, planning.state);

  if (!planning.touches(lineSpan(planning, node)) || !context) {
    return [];
  }

  const style = quoteStyle(context);

  return lineStarts(planning, node).map((from) => ({
    style,
    kind: "line",
    from,
    name: lineName(from, {
      first: first.from,
      delimiter: doc.line(first.number + 1).from,
      last: last.from,
    }),
  }));
};
