import { describe, expect, test } from "bun:test";

import { imageListFilter } from "../image-list";

describe("画像一覧の状態の絞り込み", () => {
  test("4つの状態を受け取り、重複を取り除くこと", () => {
    expect(
      imageListFilter.parse({
        statuses: [
          "published",
          "unpublished",
          "processing",
          "failed",
          "failed",
        ],
      }),
    ).toEqual({
      statuses: ["published", "unpublished", "processing", "failed"],
    });
  });

  test("状態を省くことも、空の配列を渡すこともできること", () => {
    expect(imageListFilter.parse({})).toEqual({});
    expect(imageListFilter.parse({ statuses: [] })).toEqual({ statuses: [] });
  });

  test("変換失敗の理由を個別に指定できないこと", () => {
    for (const status of ["unreadable", "interrupted"]) {
      expect(imageListFilter.safeParse({ statuses: [status] }).success).toBe(
        false,
      );
    }
  });
});
