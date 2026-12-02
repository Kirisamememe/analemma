import type { SyntaxNode } from "@lezer/common";

import {
  markdownSyntax,
  tableAlignments,
  tableCells,
} from "@analemma/markdown-parser/syntax";

/** 表の列の寄せ方。 */
export type Align = "center" | "left" | "none" | "right";

/** 表の記法の中の範囲。 */
export type TableSpan = {
  /** 範囲の始まり。 */
  readonly from: number;
  /** 範囲の終わり。 */
  readonly to: number;
};

/** 表の1行。 */
export type TableRow = {
  /** 行の初めの位置。 */
  readonly from: number;
  /** 行の終わりの位置。 */
  readonly to: number;
  /** 列の数にそろえた、セルの中身の範囲。 */
  readonly cells: readonly TableSpan[];
};

/** 表の記法から読んだ、表の形。 */
export type TableShape = {
  /** 表の記法の行の数。 */
  readonly lines: number;
  /** 列の寄せ方。 */
  readonly aligns: readonly Align[];
  /** 見出しの行。 */
  readonly header: TableRow;
  /** 中身の行。 */
  readonly rows: readonly TableRow[];
};

const rowOf =
  (source: string, columns: number) =>
  (node: SyntaxNode): TableRow => {
    const cells = tableCells(node, (from, to) => source.slice(from, to));

    return {
      from: node.from,
      to: node.to,
      cells: Array.from(
        { length: columns },
        (_, index) => cells[index] ?? { from: node.to, to: node.to },
      ),
    };
  };

/** 表の記法から、表の形を読む。 */
export const readTable = (
  source: string,
  table = markdownSyntax.parse(source).topNode.getChild("Table"),
): TableShape | undefined => {
  const header = table?.getChild("TableHeader") ?? null;
  const delimiter = table?.getChild("TableDelimiter") ?? null;

  if (table === null || header === null || delimiter === null) {
    return undefined;
  }

  const aligns = tableAlignments(source.slice(delimiter.from, delimiter.to));
  const columns = aligns.length;
  const read = rowOf(source, columns);

  return {
    lines: source.split("\n").length,
    aligns: aligns.map((align) => align ?? "none"),
    header: read(header),
    rows: table.getChildren("TableRow").map((row) => read(row)),
  };
};
