import type { SyntaxNode } from "@lezer/common";

import type { Look } from "../looks/look";
import { lineSpan, lineStarts, type Planning } from "../looks/planning";

/** 表の記法の行の数を、描いた表を包む要素と、元の記法の行に渡す、CSS の変数の名前。 */
export const TABLE_LINES = "--mde-table-lines";

/** 表が、部品に置き換えて描く場所(本文の一番外)にあるか。 */
export const isDrawnTable = (node: SyntaxNode): boolean =>
  node.name === "Table" && node.parent?.name === "Document";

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
  const lines = last.number - first.number + 1;

  if (!isDrawnTable(node) || !planning.touches(lineSpan(planning, node))) {
    return [];
  }

  return lineStarts(planning, node).map((from) => ({
    kind: "line",
    from,
    name: lineName(from, {
      first: first.from,
      delimiter: doc.line(first.number + 1).from,
      last: last.from,
    }),
    style: `${TABLE_LINES}: ${String(lines)}`,
  }));
};
