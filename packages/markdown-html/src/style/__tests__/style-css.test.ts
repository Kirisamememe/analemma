import { describe, expect, test } from "bun:test";

import { toStyleCss } from "../style-css";

const rulesOf = (css: string): string[] =>
  css
    .split("\n")
    .filter((line) => line.endsWith("{") && !line.startsWith("@layer"))
    .map((line) => line.trim().replace(/ \{$/v, ""));

describe("selector", () => {
  test.each([
    ["&", ":where(.markdown)"],
    ["h1, h2", ":where(.markdown) :where(h1, h2)"],
    ["& > * + *", ":where(.markdown) > :where(* + *)"],
    [
      "& > * + table, table + *",
      ":where(.markdown) > :where(* + table, table + *)",
    ],
    ["ul > li::before", ":where(.markdown) :where(ul > li)::before"],
    [
      "pre[data-language]::before",
      ":where(.markdown) :where(pre[data-language])::before",
    ],
  ])(
    "%s を、本文の class の中の、:where() で包んだ %s にすること",
    (key, selector) => {
      expect(rulesOf(toStyleCss({ [key]: { margin: "0" } }))).toEqual([
        selector,
      ]);
    },
  );
});

test("プロパティの名前を、camelCase から CSS の名前にし、書いた順に並べること", () => {
  expect(
    toStyleCss({
      "&": { maxInlineSize: "40rem", color: "red" },
      p: { marginBlockStart: "1rem" },
    }),
  ).toBe(
    [
      "@layer theme, base, components, utilities;",
      "",
      "@layer components {",
      "  :where(.markdown) {",
      "    max-inline-size: 40rem;",
      "    color: red;",
      "  }",
      "",
      "  :where(.markdown) :where(p) {",
      "    margin-block-start: 1rem;",
      "  }",
      "}",
      "",
    ].join("\n"),
  );
});
