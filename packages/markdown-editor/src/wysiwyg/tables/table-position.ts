import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { wholeSyntaxTree } from "../../editor/markdown-language";
import { readTable } from "./table-shape";

/** 描いた表の中の、押したセル。 */
export type CellPick = {
  /** 表の記法の中の、行の番号(見出しの行が 0)。 */
  readonly line: number;
  /** 行の中の、セルの番号。 */
  readonly column: number;
};

/** 描いた表の場所と、押したセル。 */
export type TablePress = {
  /** 描いた表が置き換えている範囲の始まり。 */
  readonly from: number;
  /** 押したセル。 */
  readonly cell?: CellPick;
};

const BODY_OFFSET = 2;

const tableAround = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || node.name === "Table" ? node : tableAround(node.parent);

/** 描いた表の、押したセルの中身の初めの、本文の中の位置を返す。 */
export const cellPosition = (
  state: EditorState,
  { cell, from }: TablePress,
): number => {
  const table = tableAround(
    wholeSyntaxTree(state).resolveInner(state.doc.lineAt(from).to, -1),
  );

  const shape =
    table === null
      ? undefined
      : readTable(state.sliceDoc(table.from, table.to));

  const row =
    cell?.line === 0
      ? shape?.header
      : shape?.rows[(cell?.line ?? 0) - BODY_OFFSET];

  const found = cell === undefined ? undefined : row?.cells[cell.column];

  return table === null || found === undefined ? from : table.from + found.from;
};

/** 表の記法の中の行の番号に当たる、描いた表の行の番号を返す。 */
export const drawnRowIndex = (line: number): number => Math.max(0, line - 1);

/** 描いた表の行の番号に当たる、表の記法の中の行の番号を返す。 */
export const drawnRowLine = (rowIndex: number): number =>
  rowIndex === 0 ? 0 : rowIndex + 1;
