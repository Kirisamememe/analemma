import { expect, test } from "bun:test";

import { loadImageCounts } from "../image-counts-query";

import { createFakeApi } from "@/testing/create-fake-api";

test("タグ無しを選んだときは、その条件を server に渡して状態別の枚数を読む", async () => {
  const { api } = createFakeApi({
    "admin/images/counts": (filter) => ({
      output: {
        total: 93,
        untagged: 1,
        any: 1,
        all: 1,
        byStatus: [
          { status: "failed", count: filter.tags === "untagged" ? 1 : 5 },
        ],
        byTag: [],
      },
    }),
  });

  expect((await loadImageCounts(api, { tags: "untagged" })).byStatus).toEqual([
    { status: "failed", count: 1 },
  ]);
});
