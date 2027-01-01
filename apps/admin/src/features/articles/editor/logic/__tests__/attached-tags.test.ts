import { expect, test } from "bun:test";

import { changeAttachedTags } from "../attached-tags";

const SEA = { id: "sea", name: "海" };
const WINTER = { id: "winter", name: "冬" };

test("付けたタグを足し、外したタグを除く", () => {
  expect(changeAttachedTags([SEA], { tag: WINTER, assigned: true })).toEqual([
    SEA,
    WINTER,
  ]);
  expect(
    changeAttachedTags([SEA, WINTER], { tag: SEA, assigned: false }),
  ).toEqual([WINTER]);
});

test("付いているタグをもう一度付けても、重複させない", () => {
  expect(changeAttachedTags([SEA], { tag: SEA, assigned: true })).toEqual([
    SEA,
  ]);
});

test("付いていないタグを外しても、何も変えない", () => {
  expect(changeAttachedTags([SEA], { tag: WINTER, assigned: false })).toEqual([
    SEA,
  ]);
});
