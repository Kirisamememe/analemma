import { expect, test } from "bun:test";

import {
  selectedTagIds,
  toggleTag,
} from "@/components/list-filters/logic/tag-selection";

test("タグを選ぶと足し、もう一度選ぶと外す", () => {
  expect(toggleTag(undefined, "sea")).toEqual(["sea"]);
  expect(toggleTag(["sea"], "sky")).toEqual(["sea", "sky"]);
  expect(toggleTag(["sea", "sky"], "sea")).toEqual(["sky"]);
});

test("タグ無しは、選んでいたタグと入れ替わり、もう一度選ぶと外れる", () => {
  expect(toggleTag(["sea"], "untagged")).toBe("untagged");
  expect(toggleTag("untagged", "untagged")).toEqual([]);
  expect(toggleTag("untagged", "sea")).toEqual(["sea"]);
});

test("タグ無しを選んでいるときは、選んでいるタグの ID が無い", () => {
  expect(selectedTagIds("untagged")).toEqual([]);
  expect(selectedTagIds(undefined)).toEqual([]);
  expect(selectedTagIds(["sea"])).toEqual(["sea"]);
});
