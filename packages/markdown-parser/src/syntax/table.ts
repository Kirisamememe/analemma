import type { SyntaxNode } from "@lezer/common";

/** 表の列の寄せ方。 */
type Align = "center" | "left" | "right" | null;

/** 表の記法の中の範囲。 */
type TableSpan = {
  /** 範囲の始まり。 */
  readonly from: number;
  /** 範囲の終わり。 */
  readonly to: number;
};

const SPACE = /[\t ]/v;
const LEADING = /^[\t ]*/v;
const TRAILING = /[\t ]*$/v;
const BLANK = /^[\t ]*$/v;
const LEFT = /^:-+$/v;
const RIGHT = /^-+:$/v;
const CENTER = /^:-*:$/v;
const OUTER_PIPES = /^\||\|$/gv;

/** 本文の指定した範囲を返す関数。 */
type Slice = (from: number, to: number) => string;

const trimmed = (slice: Slice, { from, to }: TableSpan): TableSpan => {
  const text = slice(from, to);
  const start = from + (LEADING.exec(text)?.[0].length ?? 0);
  const end = to - (TRAILING.exec(text)?.[0].length ?? 0);

  return end > start
    ? { from: start, to: end }
    : {
        from: Math.min(to, SPACE.test(text.charAt(0)) ? from + 1 : from),
        to: Math.min(to, SPACE.test(text.charAt(0)) ? from + 1 : from),
      };
};

/** 区切り記号から、空のセルを含む各セルの範囲を返す。 */
export const tableCells = (row: SyntaxNode, slice: Slice): TableSpan[] => {
  const pipes = row.getChildren("TableDelimiter");
  const starts = [row.from, ...pipes.map((pipe) => pipe.to)];
  const ends = [...pipes.map((pipe) => pipe.from), row.to];

  return starts
    .map((from, index) => ({ from, to: ends[index] ?? row.to }))
    .filter(
      ({ from, to }, index) =>
        (index > 0 && index < starts.length - 1) ||
        !BLANK.test(slice(from, to)),
    )
    .map((span) => trimmed(slice, span));
};

const alignOf = (cell: string): Align => {
  if (CENTER.test(cell)) {
    return "center";
  }

  if (LEFT.test(cell)) {
    return "left";
  }

  return RIGHT.test(cell) ? "right" : null;
};

/** 区切りの行から、列ごとの寄せ方を返す。 */
export const tableAlignments = (delimiter: string): Align[] =>
  delimiter
    .trim()
    .replaceAll(OUTER_PIPES, "")
    .split("|")
    .map((cell) => alignOf(cell.trim()));
