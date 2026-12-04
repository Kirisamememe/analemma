import { expect, test } from "bun:test";

import {
  availableImageCounts,
  type CountedImages,
} from "../available-image-counts";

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

test("状態だけを変えたら状態別の枚数を、一致条件だけを変えたら一致条件ごとの枚数と待機中の状態を保つ", () => {
  expect(availableImageCounts({ tags, statuses: ["published"] }, last)).toEqual(
    {
      byStatus: last.counts.byStatus,
      pendingStatuses: undefined,
      matchCounts: undefined,
    },
  );
  expect(availableImageCounts({ tags, match: "all" }, last)).toEqual({
    byStatus: undefined,
    pendingStatuses: ["processing"],
    matchCounts: last.counts,
  });
  expect(availableImageCounts({}, last)).toEqual({});
});

test("状態と一致条件を続けて変えたら、どちらの枚数も前の集計から引き継がない", () => {
  expect(
    availableImageCounts({ tags, match: "all", statuses: ["published"] }, last),
  ).toEqual({
    byStatus: undefined,
    pendingStatuses: ["processing"],
    matchCounts: undefined,
  });
});
