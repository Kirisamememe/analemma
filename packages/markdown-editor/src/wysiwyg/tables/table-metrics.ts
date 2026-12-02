/** 表の高さを決める値。 */
export type TableSizes = {
  /** 描いた表の、1行の高さ。 */
  readonly row: number;
  /** 元の記法の、1行の高さの下限。 */
  readonly line: number;
};

/** 描いた表と、元の記法の、そろえた高さ。 */
export type TableHeights = {
  /** 表の全体の高さ。 */
  readonly total: number;
  /** 描いた表の、上と下の余白。 */
  readonly padding: number;
  /** 元の記法の、1行の高さ。 */
  readonly sourceLine: number;
};

/** 描いた表の1行の高さの、本文の文字の大きさに対する比率。 */
export const TABLE_ROW_RATIO = 2.4;

/** 元の記法の1行の高さの下限の、本文の文字の大きさに対する比率。 */
export const TABLE_LINE_RATIO = 1.85;

/** 本文の文字の大きさから、表の高さを決める値を作る。 */
export const tableSizes = (fontSize: number): TableSizes => ({
  row: fontSize * TABLE_ROW_RATIO,
  line: fontSize * TABLE_LINE_RATIO,
});

/** 表の記法の行の数から、描いた表と、元の記法の、そろえた高さを決める。 */
export const tableHeights = (
  lines: number,
  { line, row }: TableSizes,
): TableHeights => {
  const rendered = Math.max(0, lines - 1) * row;
  const total = Math.max(lines * line, rendered);

  return {
    total,
    padding: (total - rendered) / 2,
    sourceLine: lines === 0 ? line : total / lines,
  };
};
