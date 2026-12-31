/** 同じ年の記事のまとまり。 */
export type YearGroup<Row> = {
  /** 並べ替えに使う日時の年(日時の無い記事のまとまりは null)。 */
  readonly year: number | null;
  /** その年の記事(渡した順)。 */
  readonly rows: readonly Row[];
};

const yearOf = (datetime: string | null): number | null =>
  datetime === null ? null : new Date(datetime).getFullYear();

const newerFirst = (left: number | null, right: number | null): number => {
  if (left === right) return 0;

  if (left === null) return 1;

  if (right === null) return -1;

  return right - left;
};

/** 記事を、渡した日時の年ごとにまとめ、年の新しい順に並べる(日時の無いまとまりは最後)。 */
export const groupByYear = <Row>(
  rows: readonly Row[],
  datetimeOf: (row: Row) => string | null,
): YearGroup<Row>[] =>
  Array.from(
    Map.groupBy(rows, (row) => yearOf(datetimeOf(row))),
    ([year, grouped]) => ({ year, rows: grouped }),
  ).toSorted((left, right) => newerFirst(left.year, right.year));
