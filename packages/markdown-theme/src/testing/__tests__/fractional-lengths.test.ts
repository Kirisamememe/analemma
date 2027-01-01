import { expect, test } from "bun:test";

import { findFractionalLengths } from "../fractional-lengths";

test("変数の fallback・余白の単位の倍数(負の倍数を含む)・足し算・引き算・割り算を、1rem が 16px のときの px で数えること", () => {
  expect(
    findFractionalLengths({
      p: {
        lineHeight: "var(--markdown-line-height, 2rem)",
        marginBlockStart: "calc(var(--markdown-space, 0.25rem) * 3)",
        marginBlockEnd: "calc(var(--markdown-space, 0.25rem) * -1)",
        paddingBlock: "calc(var(--markdown-gap, 1rem) + 1.25rem) 0",
        fontSize: "calc(var(--markdown-h1-font-size, 1.75rem) - 0.125rem)",
        insetBlockStart:
          "calc(calc(var(--markdown-line-height, 2rem) - 1rem) / 2)",
      },
    }),
  ).toEqual([]);
});

test("整数の px にならない縦の長さを、selector とプロパティと一緒に返すこと", () => {
  expect(
    findFractionalLengths({
      h1: { fontSize: "1.3rem", padding: "0.5rem 0.1rem 0.1rem" },
      pre: { lineHeight: "calc(var(--markdown-space, 0.25rem) * 3) / 2" },
      hr: { insetBlockStart: "calc(0.3125rem / 2)" },
    }),
  ).toEqual([
    "h1 fontSize: 1.3rem",
    "h1 padding: 0.1rem",
    "pre lineHeight: calc(var(--markdown-space, 0.25rem) * 3) / 2",
    "hr insetBlockStart: calc(0.3125rem / 2)",
  ]);
});

test("横の長さと、長さでない値は数えないこと", () => {
  expect(
    findFractionalLengths({
      li: { paddingInlineStart: "0.3rem", height: "auto", color: "inherit" },
    }),
  ).toEqual([]);
});
