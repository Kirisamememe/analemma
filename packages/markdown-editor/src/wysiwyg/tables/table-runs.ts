import type { HideLook, Look, StyleLook, WidgetLook } from "../looks/look";
import type { TableSpan } from "./table-shape";

/** セルの中の、同じ見た目で続く文字。 */
export type Run = {
  /** 文字。 */
  readonly text: string;
  /** 付ける class。 */
  readonly names: readonly string[];
};

/** 範囲に付く見た目。 */
type RangedLook = HideLook | StyleLook | WidgetLook;

/** 始まりの位置で引けるように並べた、表の記法に重ねる見た目。 */
export type LookIndex = {
  /** 始まりの位置の順に並べた見た目。 */
  readonly looks: readonly RangedLook[];
};

/** セルの中身を作る材料。 */
export type CellSource = {
  /** 表の記法。 */
  readonly source: string;
  /** セルの中身の範囲。 */
  readonly cell: TableSpan;
  /** 表の記法に重ねる見た目。 */
  readonly looks: LookIndex;
};

const ESCAPED_PIPE = /\\\|/gv;

/** 表の記法に重ねる見た目を、始まりの位置で引けるように並べる。 */
export const indexLooks = (looks: readonly Look[]): LookIndex => ({
  looks: looks
    .flatMap((look) => (look.kind === "line" ? [] : [look]))
    .toSorted((left, right) => left.from - right.from),
});

const firstFrom = ({ looks }: LookIndex, position: number): number => {
  const search = (low: number, high: number): number => {
    const middle = Math.floor((low + high) / 2);

    if (low >= high) {
      return low;
    }

    return (looks[middle]?.from ?? position) < position
      ? search(middle + 1, high)
      : search(low, middle);
  };

  return search(0, looks.length);
};

const endFrom = ({ looks }: LookIndex, { from, to }: TableSpan): number =>
  from < looks.length && (looks[from]?.from ?? to + 1) <= to
    ? endFrom({ looks }, { from: from + 1, to })
    : from;

const looksIn = (index: LookIndex, { from, to }: TableSpan): RangedLook[] => {
  const first = firstFrom(index, from);

  return index.looks.slice(first, endFrom(index, { from: first, to }));
};

const edgesOf = (cell: TableSpan, looks: readonly RangedLook[]): number[] =>
  [
    ...new Set([
      cell.from,
      cell.to,
      ...looks.flatMap((look) => [look.from, look.to]),
    ]),
  ]
    .filter((edge) => edge >= cell.from && edge <= cell.to)
    .toSorted((left, right) => left - right);

const runOf = (text: string, over: readonly RangedLook[]): Run | undefined =>
  over.some((look) => look.kind === "hide" || look.kind === "widget")
    ? undefined
    : {
        text: text.replaceAll(ESCAPED_PIPE, "|"),
        names: over.flatMap((look) =>
          look.kind === "style" ? [look.name] : [],
        ),
      };

/** セルの中身を、隠す記号を除いて、同じ見た目で続く文字に分ける。 */
export const cellRuns = ({ cell, looks, source }: CellSource): Run[] => {
  const inside = looksIn(looks, cell);
  const edges = edgesOf(cell, inside);

  return edges
    .slice(0, -1)
    .flatMap((from, index) => {
      const to = edges[index + 1] ?? from;

      return (
        runOf(
          source.slice(from, to),
          inside.filter((look) => look.from <= from && look.to >= to),
        ) ?? []
      );
    })
    .filter((run) => run.text !== "");
};
