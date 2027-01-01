import { expect, test } from "bun:test";

import { inlineCodeFontSizes } from "../inline-code";

test.each([
  ["h1", "calc(var(--markdown-h1-font-size, 1.75rem) - 0.125rem)"],
  ["h2", "calc(var(--markdown-h2-font-size, 1.375rem) - 0.125rem)"],
  ["h3", "calc(var(--markdown-h3-font-size, 1.125rem) - 0.125rem)"],
  ["h4", "calc(var(--markdown-h4-font-size, 1rem) - 0.125rem)"],
  ["small", "calc(var(--markdown-small-font-size, 0.875rem) - 0.0625rem)"],
] as const)(
  "%s の中のインラインコードは、周りの文字の大きさの変数から、見出しでは 2px、表とキャプションでは 1px 小さくすること",
  (place, size) => {
    expect(inlineCodeFontSizes[place]).toBe(size);
  },
);
