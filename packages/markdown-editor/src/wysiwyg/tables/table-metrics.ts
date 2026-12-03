import { pxAt } from "../../theme-values";

/** 描いた表の1行と、元の記法の1行の高さ(1rem が 16px のときの px)。 */
export const TABLE_ROW = 40;

/** 描いた表の、上と下の余白(1rem が 16px のときの px)。 */
export const TABLE_PADDING = TABLE_ROW / 2;

/** 表の記法の行の数と、1rem の大きさ(px)から、表の高さ(px)を返す。 */
export const tableHeight = (lines: number, rootFontSize: number): number =>
  lines * pxAt(TABLE_ROW, rootFontSize);
