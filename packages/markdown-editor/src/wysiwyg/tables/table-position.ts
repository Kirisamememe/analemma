import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { tableCells } from "@analemma/markdown-parser/syntax";

import { wholeSyntaxTree } from "../../editor/markdown-language";

/** 描いた表の中の、クリックしたセル。 */
export type CellPick = {
  /** 表の記法の中の、行の番号(見出しの行が 0)。 */
  readonly line: number;
  /** 行の中の、セルの番号。 */
  readonly column: number;
};

/** 描いた表の場所と、クリックしたセル。 */
export type TablePress = {
  /** 描いた表が置き換えている範囲の始まり。 */
  readonly from: number;
  /** クリックしたセル。 */
  readonly cell?: CellPick;
};

const BODY_OFFSET = 2;

const tableAround = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || node.name === "Table" ? node : tableAround(node.parent);

/** クリックしたセルの中身の先頭の、本文の中の位置を返す。 */
export const cellPosition = (
  state: EditorState,
  { cell, from }: TablePress,
): number => {
  const table = tableAround(
    wholeSyntaxTree(state).resolveInner(state.doc.lineAt(from).to, -1),
  );

  if (!table || !cell) {
    return from;
  }

  const row =
    cell.line === 0
      ? table.getChild("TableHeader")
      : table.getChildren("TableRow")[cell.line - BODY_OFFSET];

  if (!row) {
    return from;
  }

  const cells = tableCells(row, (start, end) => state.sliceDoc(start, end));

  return cells[cell.column]?.from ?? row.to;
};

/** 表の記法の中の行の番号に当たる、描いた表の行の番号を返す。 */
export const drawnRowIndex = (line: number): number => Math.max(0, line - 1);

/** 描いた表の行の番号に当たる、表の記法の中の行の番号を返す。 */
export const drawnRowLine = (rowIndex: number): number =>
  rowIndex === 0 ? 0 : rowIndex + 1;
