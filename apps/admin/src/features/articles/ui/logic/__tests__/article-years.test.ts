import { describe, expect, test } from "bun:test";

import { groupByYear } from "../article-years";

/** 年ごとにまとめる記事の見本。 */
type Row = {
  /** 記事の ID。 */
  id: string;
  /** 並べ替えに使う日時。 */
  datetime: string | null;
};

const row = (id: string, datetime: string | null): Row => ({ id, datetime });

const datetimeOf = ({ datetime }: Row) => datetime;

describe("groupByYear", () => {
  test("同じ年の記事を、1つにまとめる", () => {
    const a = row("a", "2026-12-21T12:00:00Z");
    const b = row("b", "2026-03-01T12:00:00Z");
    const c = row("c", "2025-12-20T12:00:00Z");

    expect(groupByYear([a, b, c], datetimeOf)).toEqual([
      { year: 2026, rows: [a, b] },
      { year: 2025, rows: [c] },
    ]);
  });

  test("年が交互に並んでいても、同じ年の記事は1つにまとめ、まとまりを年の新しい順に、まとまりの中を渡した順に並べる", () => {
    const a = row("a", "2025-06-01T12:00:00Z");
    const b = row("b", "2026-01-10T12:00:00Z");
    const c = row("c", "2025-01-10T12:00:00Z");
    const d = row("d", "2026-12-21T12:00:00Z");
    const e = row("e", "2024-05-05T12:00:00Z");

    expect(groupByYear([a, b, c, d, e], datetimeOf)).toEqual([
      { year: 2026, rows: [b, d] },
      { year: 2025, rows: [a, c] },
      { year: 2024, rows: [e] },
    ]);
  });

  test("日時の無い記事は、どこにあっても年の無いまとまりにまとめ、最後に置く", () => {
    const a = row("a", null);
    const b = row("b", "2025-12-21T12:00:00Z");
    const c = row("c", null);
    const d = row("d", "2026-03-01T12:00:00Z");

    expect(groupByYear([a, b, c, d], datetimeOf)).toEqual([
      { year: 2026, rows: [d] },
      { year: 2025, rows: [b] },
      { year: null, rows: [a, c] },
    ]);
  });

  test("記事が無ければ、まとまりも無い", () => {
    expect(groupByYear([], datetimeOf)).toEqual([]);
  });
});
