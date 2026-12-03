import { describe, expect, test } from "bun:test";

import { sourceStyles } from "../editor/source-theme";
import { wysiwygStyles } from "../wysiwyg/wysiwyg-theme";

const VERTICAL = new Set([
  "fontSize",
  "lineHeight",
  "height",
  "paddingTop",
  "paddingBottom",
  "paddingBlock",
  "marginTop",
  "marginBottom",
  "marginBlock",
]);

const SHORTHAND = new Set(["padding", "margin"]);

const tokens = (value: string): string[] => {
  const parts = [""];
  let depth = 0;

  for (const char of value) {
    depth += char === "(" ? 1 : char === ")" ? -1 : 0;

    if (char === " " && depth === 0) {
      parts.push("");
    } else {
      parts[parts.length - 1] += char;
    }
  }

  return parts;
};

const verticalValues = (property: string, value: string): string[] => {
  if (VERTICAL.has(property)) {
    return [value];
  }

  if (SHORTHAND.has(property)) {
    const [top, , bottom] = tokens(value);

    return [top, bottom].filter((part) => part !== undefined);
  }

  return [];
};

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

  const difference = /^calc\((?<left>.+) - (?<right>.+)\)$/v.exec(
    value,
  )?.groups;

  if (difference !== undefined) {
    const left = pxAt16(difference["left"] ?? "");
    const right = pxAt16(difference["right"] ?? "");

    return left === undefined || right === undefined ? undefined : left - right;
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
    Object.entries(style).flatMap(([property, value]) =>
      verticalValues(property, String(value))
        .filter((part) => part !== "auto" && !Number.isInteger(pxAt16(part)))
        .map((part) => `${selector} ${property}: ${part}`),
    ),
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
