import type { SyntaxNode } from "@lezer/common";

import { markdownSyntax } from "@analemma/markdown-parser/syntax";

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

const SPACE = /[\t ]/v;
const LEADING = /^[\t ]*/v;
const TRAILING = /[\t ]*$/v;
const BLANK = /^[\t ]*$/v;
const LEFT = /^:-+$/v;
const RIGHT = /^-+:$/v;
const CENTER = /^:-*:$/v;
const OUTER_PIPES = /^\||\|$/gv;

const trimmed = (source: string, { from, to }: TableSpan): TableSpan => {
  const text = source.slice(from, to);
  const start = from + (LEADING.exec(text)?.[0].length ?? 0);
  const end = to - (TRAILING.exec(text)?.[0].length ?? 0);

  return end > start
    ? { from: start, to: end }
    : {
        from: Math.min(to, SPACE.test(source[from] ?? "") ? from + 1 : from),
        to: Math.min(to, SPACE.test(source[from] ?? "") ? from + 1 : from),
      };
};

const cellsOf = (source: string, row: SyntaxNode): TableSpan[] => {
  const pipes = row.getChildren("TableDelimiter");
  const starts = [row.from, ...pipes.map((pipe) => pipe.to)];
  const ends = [...pipes.map((pipe) => pipe.from), row.to];

  return starts
    .map((from, index) => ({ from, to: ends[index] ?? row.to }))
    .filter(
      ({ from, to }, index) =>
        (index > 0 && index < starts.length - 1) ||
        !BLANK.test(source.slice(from, to)),
    )
    .map((span) => trimmed(source, span));
};

const rowOf =
  (source: string, columns: number) =>
  (node: SyntaxNode): TableRow => {
    const cells = cellsOf(source, node);

    return {
      from: node.from,
      to: node.to,
      cells: Array.from(
        { length: columns },
        (_, index) => cells[index] ?? { from: node.to, to: node.to },
      ),
    };
  };

const alignOf = (cell: string): Align => {
  if (CENTER.test(cell)) {
    return "center";
  }

  if (LEFT.test(cell)) {
    return "left";
  }

  return RIGHT.test(cell) ? "right" : "none";
};

const alignsOf = (delimiter: string): Align[] =>
  delimiter
    .trim()
    .replaceAll(OUTER_PIPES, "")
    .split("|")
    .map((cell) => alignOf(cell.trim()));

/** 表の記法から、表の形を読む。 */
export const readTable = (source: string): TableShape | undefined => {
  const table = markdownSyntax.parse(source).topNode.getChild("Table");
  const header = table?.getChild("TableHeader") ?? null;
  const delimiter = table?.getChild("TableDelimiter") ?? null;

  if (table === null || header === null || delimiter === null) {
    return undefined;
  }

  const columns = cellsOf(source, header).length;
  const read = rowOf(source, columns);
  const aligns = alignsOf(source.slice(delimiter.from, delimiter.to));

  return {
    lines: source.split("\n").length,
    aligns: Array.from(
      { length: columns },
      (_, index) => aligns[index] ?? "none",
    ),
    header: read(header),
    rows: table.getChildren("TableRow").map((row) => read(row)),
  };
};
