import type { Look } from "../looks/look";
import type { TableSpan } from "./table-shape";

/** セルの中の、同じ見た目で続く文字。 */
export type Run = {
  /** 文字。 */
  readonly text: string;
  /** 付ける class。 */
  readonly names: readonly string[];
};

/** セルの中身を作る材料。 */
export type CellSource = {
  /** 表の記法。 */
  readonly source: string;
  /** セルの中身の範囲。 */
  readonly cell: TableSpan;
  /** 表の記法に重ねる見た目。 */
  readonly looks: readonly Look[];
};

const ESCAPED_PIPE = /\\\|/gv;

const covers = (look: Look, { from, to }: TableSpan): boolean =>
  look.kind !== "line" && look.from <= from && look.to >= to;

const edgesOf = ({ cell, looks }: CellSource): number[] => {
  const edges = looks.flatMap((look) =>
    look.kind === "line" ? [] : [look.from, look.to],
  );

  return [...new Set([cell.from, cell.to, ...edges])]
    .filter((edge) => edge >= cell.from && edge <= cell.to)
    .toSorted((left, right) => left - right);
};

const runOf = (
  { looks, source }: CellSource,
  piece: TableSpan,
): Run | undefined => {
  const over = looks.filter((look) => covers(look, piece));

  return over.some((look) => look.kind === "hide" || look.kind === "widget")
    ? undefined
    : {
        text: source.slice(piece.from, piece.to).replaceAll(ESCAPED_PIPE, "|"),
        names: over.flatMap((look) =>
          look.kind === "style" ? [look.name] : [],
        ),
      };
};

/** セルの中身を、隠す記号を除いて、同じ見た目で続く文字に分ける。 */
export const cellRuns = (cell: CellSource): Run[] => {
  const edges = edgesOf(cell);

  return edges
    .slice(0, -1)
    .flatMap(
      (from, index) =>
        runOf(cell, { from, to: edges[index + 1] ?? from }) ?? [],
    )
    .filter((run) => run.text !== "");
};
