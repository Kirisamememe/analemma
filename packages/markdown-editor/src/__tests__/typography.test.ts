import { describe, expect, test } from "bun:test";

import { sourceStyles } from "../editor/source-theme";
import { wysiwygStyles } from "../wysiwyg/wysiwyg-theme";

const VERTICAL = new Set([
  "fontSize",
  "lineHeight",
  "height",
  "paddingTop",
  "paddingBlock",
]);

const pxAt16 = (value: string): number | undefined => {
  const fallback = /^var\(--[\w\-]+, (?<inner>.+)\)$/v.exec(value)?.groups?.[
    "inner"
  ];

  if (fallback !== undefined) {
    return pxAt16(fallback);
  }

  const multiple = /^calc\((?<unit>.+) \* (?<count>\d+)\)$/v.exec(
    value,
  )?.groups;

  if (multiple !== undefined) {
    const unit = pxAt16(multiple["unit"] ?? "");

    return unit === undefined ? undefined : unit * Number(multiple["count"]);
  }

  const length = /^(?<amount>-?\d+(?:\.\d+)?)(?<unit>rem|px)$/v.exec(
    value,
  )?.groups;

  if (length !== undefined) {
    return Number(length["amount"]) * (length["unit"] === "rem" ? 16 : 1);
  }

  return value === "0" ? 0 : undefined;
};

const fractional = (
  styles: Readonly<Record<string, Readonly<Record<string, unknown>>>>,
): string[] =>
  Object.entries(styles).flatMap(([selector, style]) =>
    Object.entries(style)
      .filter(
        ([property, value]) =>
          VERTICAL.has(property) &&
          value !== "auto" &&
          !(typeof value === "string" && Number.isInteger(pxAt16(value))),
      )
      .map(([property, value]) => `${selector} ${property}: ${String(value)}`),
  );

describe("文字の大きさと行の高さ", () => {
  test.each([
    ["WYSIWYG エディタ", wysiwygStyles],
    ["ソースエディタ", sourceStyles],
  ] as const)(
    "%s の、文字の大きさ・行の高さ・縦の余白が、1rem が 16px のときに、整数の px になること",
    (_, styles) => {
      expect(fractional(styles)).toEqual([]);
    },
  );
});
