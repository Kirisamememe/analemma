import { TABLE_ROW_HEIGHT } from "@analemma/markdown-theme";

import { pxAt } from "../../theme-values";

/** 表の記法の行の数と、1rem の大きさ(px)から、表の高さ(px)を返す。 */
export const tableHeight = (lines: number, rootFontSize: number): number =>
  lines * pxAt(TABLE_ROW_HEIGHT, rootFontSize);
