import { expect, test } from "bun:test";

import { filterBandView } from "../filter-band-view";

const READY = {
  list: "ready",
  tags: "Loaded",
  hasFailed: false,
  isCounted: true,
  isEmpty: false,
  hasMultipleTags: false,
} as const;

const band = (
  shown: Partial<
    Record<"showsRail" | "showsConditions" | "showsFailure", boolean>
  >,
) => ({
  _tag: "Band" as const,
  showsRail: false,
  showsConditions: false,
  showsFailure: false,
  ...shown,
});

test("一覧・タグ・枚数がそろったら、タグの列と条件の行を出す", () => {
  expect(filterBandView(READY)).toEqual(
    band({ showsRail: true, showsConditions: true }),
  );
});

test("一覧を待つ間は、タグや枚数を読み込めなくても、skeleton のままにする", () => {
  const waiting = { ...READY, list: "waiting" } as const;

  expect(filterBandView(waiting)._tag).toBe("Skeleton");
  expect(
    filterBandView({ ...waiting, tags: "Failed", hasFailed: true })._tag,
  ).toBe("Skeleton");
});

test("一覧が出た後も、タグか最初の枚数を待つ間は skeleton にする", () => {
  expect(filterBandView({ ...READY, tags: "Loading" })._tag).toBe("Skeleton");
  expect(filterBandView({ ...READY, isCounted: false })._tag).toBe("Skeleton");
});

test("タグだけを読み込めなければ、知らせと条件の行を出す", () => {
  expect(filterBandView({ ...READY, tags: "Failed", hasFailed: true })).toEqual(
    band({ showsConditions: true, showsFailure: true }),
  );
});

test("最初の枚数を読み込めなければ、知らせだけを出す", () => {
  expect(
    filterBandView({ ...READY, isCounted: false, hasFailed: true }),
  ).toEqual(band({ showsFailure: true }));
});

test("画像が1枚も無ければ絞り込みバーを出さず、読み込めなかったときは知らせだけを出す", () => {
  const empty = { ...READY, isEmpty: true };

  expect(filterBandView(empty)._tag).toBe("Hidden");
  expect(filterBandView({ ...empty, hasFailed: true })).toEqual(
    band({ showsFailure: true }),
  );
});

test("2つ以上のタグで絞り込んでいてタグを読み込めなければ、解除するタグを表示できないので、条件の行も出さない", () => {
  expect(
    filterBandView({
      ...READY,
      tags: "Failed",
      hasFailed: true,
      hasMultipleTags: true,
    }),
  ).toEqual(band({ showsFailure: true }));
});

test("一覧を読み込めなければ、知らせを出さず、使える操作だけを残す", () => {
  const failed = { ...READY, list: "failed" } as const;

  expect(filterBandView({ ...failed, hasFailed: true })).toEqual(
    band({ showsRail: true, showsConditions: true }),
  );
  expect(
    filterBandView({ ...failed, hasFailed: true, isCounted: false })._tag,
  ).toBe("Hidden");
});

test("一覧を読み込めないときの条件の行は、タグを待つ間も、タグを読み込めなくても残す", () => {
  const failed = { ...READY, list: "failed" } as const;

  expect(filterBandView({ ...failed, tags: "Loading" })).toEqual(
    band({ showsConditions: true }),
  );
  expect(
    filterBandView({ ...failed, tags: "Failed", hasFailed: true }),
  ).toEqual(band({ showsConditions: true }));
});
