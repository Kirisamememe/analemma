import { describe, expect, test } from "bun:test";

import {
  imageListFilter,
  imageListPage,
  readImageCursor,
  writeImageCursor,
} from "../image-list";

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

describe("画像一覧の cursor", () => {
  const id = "019b0000-0000-7000-8000-00000000000a";

  for (const { name, order, takenAt, read } of [
    {
      name: "撮影日時順では、日時の中の `:` も含めて読み戻せること",
      order: "taken",
      takenAt: "2026-05-03T10:20:30",
      read: "2026-05-03T10:20:30",
    },
    {
      name: "撮影日時順では、撮影日時の無い画像からも作れること",
      order: "taken",
      takenAt: null,
      read: null,
    },
    {
      name: "アップロード順では、撮影日時を含めないこと",
      order: "uploaded",
      takenAt: "2026-05-03T10:20:30",
      read: null,
    },
    {
      name: "並び順を省くと、アップロード順の cursor を作ること",
      order: undefined,
      takenAt: "2026-05-03T10:20:30",
      read: null,
    },
  ] as const) {
    test(name, () => {
      const cursor = writeImageCursor({ id, takenAt }, order);

      expect(readImageCursor(cursor)).toEqual({ id, takenAt: read });
      expect(imageListPage.safeParse({ cursor, order }).success).toBe(true);
    });
  }
});
