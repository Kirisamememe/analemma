import { expect, test } from "bun:test";

import {
  availableImageCounts,
  type CountedImages,
  type PreviousSummary,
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
    byTag: [],
  },
};

test("状態だけを変えたら状態別の枚数を、一致条件の集計に失敗したら一致条件ごとの枚数と状態名を保つ", () => {
  expect(
    availableImageCounts(
      { tags, statuses: ["published"] },
      { last, loading: false },
    ),
  ).toEqual({
    byStatus: last.counts.byStatus,
    matchCounts: undefined,
  });
  expect(
    availableImageCounts({ tags, match: "all" }, { last, loading: false }),
  ).toEqual({
    pendingStatuses: ["processing"],
    matchCounts: last.counts,
  });
  expect(availableImageCounts({}, { last, loading: false })).toEqual({});
});

test("状態と一致条件を続けて変えて集計に失敗したら、どちらの枚数も前の集計から引き継がない", () => {
  expect(
    availableImageCounts(
      { tags, match: "all", statuses: ["published"] },
      { last, loading: false },
    ),
  ).toEqual({
    pendingStatuses: ["processing"],
    matchCounts: undefined,
  });
});

test("タグや一致条件の集計を待つ間だけ、直前の集計を要約に残す", () => {
  const previousSummary: PreviousSummary = {
    byStatus: last.counts.byStatus,
    match: "any",
  };

  expect(
    availableImageCounts({}, { last, loading: true }).previousSummary,
  ).toEqual(previousSummary);
  expect(
    availableImageCounts({ tags, match: "all" }, { last, loading: true })
      .previousSummary,
  ).toEqual(previousSummary);
  expect(
    availableImageCounts({ tags }, { last, loading: true }).previousSummary,
  ).toBeUndefined();
  expect(
    availableImageCounts({}, { last: undefined, loading: true })
      .previousSummary,
  ).toBeUndefined();
  expect(
    availableImageCounts({}, { last, loading: false }).previousSummary,
  ).toBeUndefined();
});
