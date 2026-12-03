import { describe, expect, test } from "bun:test";

import { tableHeight } from "../table-metrics";

describe("表の高さ", () => {
  test("表の高さが、元の記法の行の数に、1行の高さを掛けた値になること", () => {
    expect(tableHeight(5, 16)).toBe(200);
  });

  test("1rem の大きさに合わせて、表の高さが変わること", () => {
    expect(tableHeight(5, 20)).toBe(250);
  });
});
