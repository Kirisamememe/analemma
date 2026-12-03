import { expect, test } from "bun:test";

import { inlineCodeFontSizes } from "../inline-code";
import { markdownVariables } from "../variables";

test.each([
  ["h1", markdownVariables.h1FontSize],
  ["h2", markdownVariables.h2FontSize],
  ["h3", markdownVariables.h3FontSize],
  ["h4", markdownVariables.h4FontSize],
  ["small", markdownVariables.smallFontSize],
] as const)(
  "%s の中の行内のコードの大きさは、周りの文字の大きさの変数から決まること",
  (place, size) => {
    expect(inlineCodeFontSizes[place]).toContain(`var(${size.name},`);
  },
);
