import { describe, expect, test } from "bun:test";

import { shownStatuses, filterSummary } from "../filter-popover";

const statuses = [
  { status: "published", label: "公開中", count: 4 },
  { status: "unpublished", label: "非公開", count: 0 },
] as const;

describe("shownStatuses", () => {
  test("1件も無い状態は出さない", () => {
    expect(shownStatuses(statuses, []).map(({ status }) => status)).toEqual([
      "published",
    ]);
  });

  test("1件も無くても、チェックしている状態は出す", () => {
    expect(
      shownStatuses(statuses, ["unpublished"]).map(({ status }) => status),
    ).toEqual(["published", "unpublished"]);
  });
});

describe("filterSummary", () => {
  test("チェックしている状態だけを使っている条件(active)にし、表示する状態の名前と件数を並べる", () => {
    expect(
      filterSummary({
        statuses,
        selected: ["unpublished"],
        match: undefined,
        locale: "ja",
      }),
    ).toEqual([
      { id: "published", label: "公開中", detail: "4", active: false },
      { id: "unpublished", label: "非公開", detail: "0", active: true },
    ]);
  });

  test("1件も無く、チェックしていない状態は並べない", () => {
    expect(
      filterSummary({
        statuses,
        selected: [],
        match: undefined,
        locale: "ja",
      }).map(({ id }) => id),
    ).toEqual(["published"]);
  });

  test("件数は、画面の言語の書き方で区切る", () => {
    expect(
      filterSummary({
        statuses: [{ status: "published", label: "Published", count: 12_345 }],
        selected: [],
        match: undefined,
        locale: "en",
      })[0]?.detail,
    ).toBe("12,345");
  });

  test("タグの一致条件を、状態の後ろに並べる", () => {
    expect(
      filterSummary({
        statuses: statuses.slice(0, 1),
        selected: [],
        match: "いずれかのタグを含む",
        locale: "ja",
      }).at(-1),
    ).toEqual({ id: "match", label: "いずれかのタグを含む" });
  });
});
