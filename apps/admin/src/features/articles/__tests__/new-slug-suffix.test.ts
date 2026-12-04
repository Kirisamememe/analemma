import { describe, expect, test } from "bun:test";

import { newSlugSuffix } from "../new-slug-suffix";

describe("newSlugSuffix", () => {
  test("小文字の16進8桁になる", () => {
    expect(newSlugSuffix()).toMatch(/^[0-9a-f]{8}$/v);
  });

  test("続けて呼んでも、同じ値が並ばない", () => {
    const values = new Set(Array.from({ length: 20 }, () => newSlugSuffix()));

    expect(values.size).toBe(20);
  });
});
