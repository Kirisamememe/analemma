import { describe, expect, test } from "bun:test";

import { GAP_VARIANTS, GAP_X_VARIANTS, GAP_Y_VARIANTS } from "../space";

describe("space の gap variant 定義", () => {
  test("gap・gapX・gapY が同じスケールを持ち、対応する class を返すこと", () => {
    const scales = Object.keys(GAP_VARIANTS);

    expect(Object.keys(GAP_X_VARIANTS)).toEqual(scales);
    expect(Object.keys(GAP_Y_VARIANTS)).toEqual(scales);

    for (const [scale, value] of Object.entries(GAP_VARIANTS)) {
      expect(value).toBe(`gap-${scale}`);
    }

    for (const [scale, value] of Object.entries(GAP_X_VARIANTS)) {
      expect(value).toBe(`gap-x-${scale}`);
    }

    for (const [scale, value] of Object.entries(GAP_Y_VARIANTS)) {
      expect(value).toBe(`gap-y-${scale}`);
    }
  });
});
