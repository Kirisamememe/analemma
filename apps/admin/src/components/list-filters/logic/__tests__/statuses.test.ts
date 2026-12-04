import { expect, test } from "bun:test";

import { normalizeStatuses, sameNormalizedStatuses } from "../statuses";

test("状態の重複を除いて昇順に並べ、元の配列を変えない", () => {
  const selected = ["published", "failed", "published"] as const;
  expect(normalizeStatuses(selected)).toEqual(["failed", "published"]);
  expect(selected).toEqual(["published", "failed", "published"]);
});

test("状態を選んでいなければ、状態の指定を省く", () => {
  expect(normalizeStatuses([])).toBeUndefined();
  expect(normalizeStatuses(undefined)).toBeUndefined();
});

test("選んだ順や重複が違っても同じ状態なら等しく、状態の違いや選択の有無は区別する", () => {
  const both = normalizeStatuses(["unpublished", "published", "published"]);
  expect(sameNormalizedStatuses(both, ["published", "unpublished"])).toBe(true);
  expect(sameNormalizedStatuses(both, ["published"])).toBe(false);
  expect(sameNormalizedStatuses(["published"], ["unpublished"])).toBe(false);
  expect(sameNormalizedStatuses(both, undefined)).toBe(false);
  expect(sameNormalizedStatuses(undefined, undefined)).toBe(true);
});
