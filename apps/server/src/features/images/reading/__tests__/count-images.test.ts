import { expect, test } from "bun:test";

import { toCounts } from "@/features/images/reading/count-images";

test("変換失敗を選ぶと、両方の理由を一致条件ごとに合計し、内訳には選んでいない状態も残すこと", () => {
  expect(
    toCounts(
      [
        { status: "unreadable", total: 3, untagged: 0, any: 3, all: 1 },
        { status: "interrupted", total: 4, untagged: 1, any: 3, all: 2 },
        { status: "published", total: 6, untagged: 2, any: 4, all: 3 },
      ],
      { statuses: ["failed"], match: "all" },
    ),
  ).toEqual({
    total: 13,
    untagged: 3,
    any: 6,
    all: 3,
    byStatus: [
      { status: "published", count: 3 },
      { status: "failed", count: 3 },
    ],
  });
});
