/** selector ごとの、CSS のプロパティ(camelCase)と値。 */
export type Styles = Readonly<
  Record<string, Readonly<Record<string, unknown>>>
>;

const SINGLE = new Set([
  "fontSize",
  "lineHeight",
  "height",
  "blockSize",
  "paddingTop",
  "paddingBottom",
  "paddingBlockStart",
  "paddingBlockEnd",
  "marginTop",
  "marginBottom",
  "marginBlockStart",
  "marginBlockEnd",
  "insetBlockStart",
]);

const BOTH = new Set(["paddingBlock", "marginBlock"]);
const SHORTHAND = new Set(["padding", "margin"]);
const KEYWORDS = new Set(["auto", "inherit"]);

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
  if (SINGLE.has(property)) {
    return [value];
  }

  if (BOTH.has(property)) {
    return tokens(value);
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

  const product =
    /^(?:calc)?\((?<unit>.+) (?<sign>[*\/]) (?<count>-?\d+)\)$/v.exec(
      value,
    )?.groups;

  if (product !== undefined) {
    const unit = pxAt16(product["unit"] ?? "");
    const count = Number(product["count"]);

    if (unit === undefined) {
      return undefined;
    }

    return product["sign"] === "/" ? unit / count : unit * count;
  }

  const sum = /^(?:calc)?\((?<left>.+) (?<sign>[+\-]) (?<right>.+)\)$/v.exec(
    value,
  )?.groups;

  if (sum !== undefined) {
    const left = pxAt16(sum["left"] ?? "");
    const right = pxAt16(sum["right"] ?? "");

    if (left === undefined || right === undefined) {
      return undefined;
    }

    return sum["sign"] === "-" ? left - right : left + right;
  }

  const length = /^(?<amount>-?\d+(?:\.\d+)?)(?<unit>rem|px)$/v.exec(
    value,
  )?.groups;

  if (length !== undefined) {
    return Number(length["amount"]) * (length["unit"] === "rem" ? 16 : 1);
  }

  return value === "0" ? 0 : undefined;
};

/** 縦の長さのうち、1rem が 16px のときに整数の px にならないものを返す。 */
export const findFractionalLengths = (styles: Styles): string[] =>
  Object.entries(styles).flatMap(([selector, style]) =>
    Object.entries(style).flatMap(([property, value]) =>
      verticalValues(property, String(value))
        .filter(
          (part) => !KEYWORDS.has(part) && !Number.isInteger(pxAt16(part)),
        )
        .map((part) => `${selector} ${property}: ${part}`),
    ),
  );
