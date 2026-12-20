import { describe, expect, test } from "bun:test";

import { figureHeight, figureWidth } from "../figure-metrics";

const SIZES = { contentWidth: 600, maxHeight: 640, padding: 8 };

describe("画像の高さ", () => {
  test("本文の幅より広い画像は、本文の幅に縮めた高さに、余白を足すこと", () => {
    expect(figureHeight({ width: 1200, height: 800 }, SIZES)).toBe(408);
  });

  test("本文の幅より狭い画像は、元の高さに、余白を足すこと", () => {
    expect(figureHeight({ width: 300, height: 150 }, SIZES)).toBe(158);
  });

  test("高さの上限を超える縦長の画像は、上限の高さに、余白を足すこと", () => {
    expect(figureHeight({ width: 1000, height: 1500 }, SIZES)).toBe(648);
  });

  test("本文の幅より狭くても、高さの上限を超える画像は、上限の高さにすること", () => {
    expect(figureHeight({ width: 300, height: 1200 }, SIZES)).toBe(648);
  });

  test("字下げで幅が狭くなり、上限に届かない縦長の画像は、幅に合わせた高さにすること", () => {
    expect(
      figureHeight(
        { width: 1000, height: 1500 },
        { ...SIZES, contentWidth: 300 },
      ),
    ).toBe(458);
  });

  test("幅が 0 の画像は、余白だけにすること", () => {
    expect(figureHeight({ width: 0, height: 100 }, SIZES)).toBe(8);
  });
});

test("画像の高さは、引用と箇条書きの字下げを除いた幅から求めること", () => {
  const widths = { width: 656, quoteIndent: 16, listIndent: 20 };
  const contentWidth = figureWidth(["quote", "indent", 12], widths);
  expect(
    figureHeight({ width: 1200, height: 800 }, { ...SIZES, contentWidth }),
  ).toBe(408);
  expect(figureWidth(["quote", "bullet"], { ...widths, width: 30 })).toBe(0);
});
