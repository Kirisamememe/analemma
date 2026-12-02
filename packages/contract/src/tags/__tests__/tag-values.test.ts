import { describe, expect, test } from "bun:test";

import { tagName } from "../tag-values";

describe("タグの名前", () => {
  test("前後の空白を取り除いた上で10文字まで受け、11文字以上は断ること", () => {
    expect(tagName.minLength).toBe(1);
    expect(tagName.maxLength).toBe(10);
    expect(tagName.safeParse("山".repeat(10))).toEqual({
      success: true,
      data: "山".repeat(10),
    });
    expect(tagName.safeParse(`　 ${"山".repeat(10)} `)).toEqual({
      success: true,
      data: "山".repeat(10),
    });
    expect(tagName.safeParse("山".repeat(11)).success).toBe(false);
  });

  test("空白だけ、制御文字、改行、対になっていないサロゲートを断ること", () => {
    for (const invalid of ["", "　 ", "山\n海", "山\u0000道", "\uD800"]) {
      expect(tagName.safeParse(invalid).success).toBe(false);
    }
  });
});
