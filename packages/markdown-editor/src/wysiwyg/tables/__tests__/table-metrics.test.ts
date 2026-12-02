import { describe, expect, test } from "bun:test";

import { tableHeights, tableSizes } from "../table-metrics";

const SIZES = { row: 40, line: 30 };

describe("表の高さ", () => {
  test("行の少ない表は、元の記法の高さに合わせ、差を、描いた表の上下の余白にすること", () => {
    expect(tableHeights(3, SIZES)).toEqual({
      total: 90,
      padding: 5,
      sourceLine: 30,
    });
  });

  test("行の多い表は、描いた表の高さに合わせ、差の分だけ、元の記法の行を高くすること", () => {
    expect(tableHeights(10, SIZES)).toEqual({
      total: 360,
      padding: 0,
      sourceLine: 36,
    });
  });

  test("描いた表の高さ(行と余白)と、元の記法の高さ(行)が、行の数によらず、同じになること", () => {
    const sizes = tableSizes(16);

    expect(
      Array.from({ length: 40 }, (_, index) => index + 2).filter((lines) => {
        const { padding, sourceLine, total } = tableHeights(lines, sizes);
        const rendered = (lines - 1) * sizes.row + padding * 2;
        const written = lines * sourceLine;

        return (
          Math.abs(rendered - total) > 1e-9 || Math.abs(written - total) > 1e-9
        );
      }),
    ).toEqual([]);
  });

  test("元の記法の行の高さを、下限より低くしないこと", () => {
    const sizes = tableSizes(16);

    expect(
      Array.from({ length: 40 }, (_, index) => index + 2).filter(
        (lines) => tableHeights(lines, sizes).sourceLine < sizes.line,
      ),
    ).toEqual([]);
  });
});
