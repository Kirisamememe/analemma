import { expect, test } from "bun:test";

import { normalizeTagFilter, sameNormalizedTagFilter } from "../tag-filter";

const sea = "019b0000-0000-7000-8000-00000000000a";
const sky = "019b0000-0000-7000-8000-00000000000b";

test("タグの ID を小文字にそろえて重複を除き、昇順に並べて既定の一致条件を省く", () => {
  const tags = [sky.toUpperCase(), sea, sky];

  expect(normalizeTagFilter({ tags, match: "any" })).toStrictEqual({
    tags: [sea, sky],
  });
  expect(tags).toEqual([sky.toUpperCase(), sea, sky]);
});

test("最後のタグを外しても一致条件を保ち、タグ無しを選ぶと既定に戻す", () => {
  expect(normalizeTagFilter({ tags: [] })).toStrictEqual({});
  expect(normalizeTagFilter({ tags: [], match: "all" })).toStrictEqual({
    match: "all",
  });
  expect(normalizeTagFilter({ tags: "untagged", match: "all" })).toStrictEqual({
    tags: "untagged",
  });
});

test("タグの選択順が違っても、正規化したタグと一致条件が同じなら等しい", () => {
  const both = normalizeTagFilter({ tags: [sky, sea], match: "all" });

  expect(
    sameNormalizedTagFilter(both, { tags: [sea, sky], match: "all" }),
  ).toBe(true);
  expect(sameNormalizedTagFilter(both, { tags: [sea, sky] })).toBe(false);
  expect(sameNormalizedTagFilter({ tags: [sea] }, { tags: [sky] })).toBe(false);
  expect(sameNormalizedTagFilter({ tags: "untagged" }, {})).toBe(false);
  expect(
    sameNormalizedTagFilter({ tags: "untagged" }, { tags: "untagged" }),
  ).toBe(true);
});
