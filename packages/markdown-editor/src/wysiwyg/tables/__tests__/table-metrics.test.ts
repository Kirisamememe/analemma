import { describe, expect, test } from "bun:test";

import { TABLE_PADDING, TABLE_ROW, tableHeight } from "../table-metrics";

describe("表の高さ", () => {
  test("表の高さが、元の記法の行の数に、1行の高さを掛けた値になること", () => {
    expect(tableHeight(5, 16)).toBe(200);
  });

  test("1rem の大きさに合わせて、表の高さが変わること", () => {
    expect(tableHeight(5, 20)).toBe(250);
  });

  test("描いた表の高さ(行と上下の余白)と、元の記法の高さ(行)が、行の数によらず、同じになること", () => {
    expect(
      Array.from({ length: 40 }, (_, index) => index + 2).filter(
        (lines) =>
          (lines - 1) * TABLE_ROW + TABLE_PADDING * 2 !== lines * TABLE_ROW,
      ),
    ).toEqual([]);
  });
});
