import { describe, expect, test } from "bun:test";
import { PNG } from "pngjs";

import { comparePng } from "../compare";

type SolidImageInput = {
  /** 幅(px)。 */
  readonly width: number;
  /** 高さ(px)。 */
  readonly height: number;
  /** RGBA の色。 */
  readonly rgba: readonly [number, number, number, number];
};

const createSolidPng = ({ width, height, rgba }: SolidImageInput): Buffer => {
  const png = new PNG({ width, height });

  for (let index = 0; index < png.data.length; index += 4) {
    png.data[index] = rgba[0];
    png.data[index + 1] = rgba[1];
    png.data[index + 2] = rgba[2];
    png.data[index + 3] = rgba[3];
  }

  return PNG.sync.write(png);
};

describe("comparePng", () => {
  test("同じ PNG なら差分 0 で差分画像を生成しないこと", () => {
    const image = createSolidPng({
      width: 8,
      height: 8,
      rgba: [255, 255, 255, 255],
    });

    const result = comparePng({ base: image, head: image, threshold: 0.1 });

    expect(result.diffPixels).toBe(0);
    expect(result.totalPixels).toBe(64);
    expect(result.sizeMismatch).toBeUndefined();
    expect(result.diffPng).toBeUndefined();
  });

  test("1ピクセルでも色が違えば差分ピクセル数と差分画像を返すこと", () => {
    const base = createSolidPng({
      width: 4,
      height: 4,
      rgba: [255, 255, 255, 255],
    });

    const headPng = PNG.sync.read(base);
    headPng.data[0] = 0;
    headPng.data[1] = 0;
    headPng.data[2] = 0;

    const result = comparePng({
      base,
      head: PNG.sync.write(headPng),
      threshold: 0.1,
    });

    expect(result.diffPixels).toBe(1);
    expect(result.sizeMismatch).toBeUndefined();
    expect(result.diffPng).toBeDefined();
  });

  test("寸法が違うときは sizeMismatch と差分画像を返すこと", () => {
    const base = createSolidPng({
      width: 4,
      height: 4,
      rgba: [200, 200, 200, 255],
    });

    const head = createSolidPng({
      width: 4,
      height: 6,
      rgba: [200, 200, 200, 255],
    });

    const result = comparePng({ base, head, threshold: 0.1 });

    expect(result.sizeMismatch).toEqual({
      base: { width: 4, height: 4 },
      head: { width: 4, height: 6 },
    });
    expect(result.diffPixels).toBeGreaterThan(0);
    expect(result.diffPng).toBeDefined();
  });
});
