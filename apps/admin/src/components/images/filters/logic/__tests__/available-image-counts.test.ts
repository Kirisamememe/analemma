import { expect, test } from "bun:test";

import {
  availableImageCounts,
  processingCount,
} from "../available-image-counts";

import type { CountedImages } from "@/queries/images-query";

const tags = ["海", "空"];

const last: CountedImages = {
  filter: { tags },
  counts: {
    total: 4,
    untagged: 1,
    any: 3,
    all: 1,
    byStatus: [{ status: "processing", count: 3 }],
  },
};

test("状態だけを変えたら状態別の枚数を、一致条件だけを変えたら一致条件ごとの枚数を保つ", () => {
  expect(availableImageCounts({ tags, statuses: ["published"] }, last)).toEqual(
    { byStatus: last.counts.byStatus, matchCounts: undefined },
  );
  expect(availableImageCounts({ tags, match: "all" }, last)).toEqual({
    byStatus: undefined,
    matchCounts: last.counts,
  });
  expect(availableImageCounts({}, last)).toEqual({});
});

test("集計に変換中が含まれていなければ0枚とする", () => {
  expect(processingCount(last.counts)).toBe(3);
  expect(processingCount({ ...last.counts, byStatus: [] })).toBe(0);
});
