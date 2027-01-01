import { describe, expect, test } from "bun:test";

import { cssValue } from "../css-value";
import { themeCss } from "../theme-css";
import {
  markdownVariables,
  TABLE_PADDING_BLOCK,
  TABLE_ROW_HEIGHT,
} from "../variables";

const REM = /(?<amount>[\d.]+)rem/gv;

describe("本文の見た目の変数", () => {
  test("変数の名前は、どれも --markdown- で始まり、重複しないこと", () => {
    const names = Object.values(markdownVariables).map(({ name }) => name);

    expect(names.every((name) => name.startsWith("--markdown-"))).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });

  test("描いた表の高さ(行と上下の余白)と、元の記法の高さ(行)が、行の数によらず、同じになること", () => {
    expect(
      Array.from({ length: 40 }, (_, index) => index + 2).filter(
        (lines) =>
          (lines - 1) * TABLE_ROW_HEIGHT + TABLE_PADDING_BLOCK * 2 !==
          lines * TABLE_ROW_HEIGHT,
      ),
    ).toEqual([]);
  });

  test("大きさの既定の値は、1rem が 16px のとき、どれも整数の px になること", () => {
    const sizes = Object.values(markdownVariables).flatMap((variable) =>
      "value" in variable
        ? [...variable.value.matchAll(REM)].map((match) =>
            Number(match.groups?.["amount"]),
          )
        : [],
    );

    expect(sizes.length).toBeGreaterThan(0);
    expect(sizes.filter((amount) => !Number.isInteger(amount * 16))).toEqual(
      [],
    );
  });
});

describe("cssValue", () => {
  test("既定の値を持つ変数は、定義されていなければ、既定の値を使うこと", () => {
    expect(cssValue(markdownVariables.accent)).toBe(
      "var(--markdown-accent, light-dark(#2f6feb, #7fabff))",
    );
  });

  test("fallback の変数を持つ変数は、定義されていなければ、fallback の変数を読むこと", () => {
    expect(cssValue(markdownVariables.link)).toBe(
      "var(--markdown-link, var(--markdown-accent, light-dark(#2f6feb, #7fabff)))",
    );
  });

  test("親の値を使う変数は、定義されていなければ、親の値を使うこと", () => {
    expect(cssValue(markdownVariables.heading)).toBe(
      "var(--markdown-heading, inherit)",
    );
  });
});

describe("themeCss", () => {
  test("既定の値を持つ変数だけを、theme の layer の :root に置くこと", () => {
    const css = themeCss();

    expect(css.startsWith("@layer theme {\n  :root {\n")).toBe(true);
    expect(css).toContain(
      "    --markdown-accent: light-dark(#2f6feb, #7fabff);",
    );
    expect(css).not.toContain("--markdown-link");
    expect(css).not.toContain("--markdown-heading");
  });
});
