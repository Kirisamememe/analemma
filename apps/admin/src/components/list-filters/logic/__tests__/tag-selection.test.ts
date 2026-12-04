import { expect, test } from "bun:test";

import {
  conditionKey,
  isSelected,
  selectedTagIds,
  toggleTag,
} from "@/components/list-filters/logic/tag-selection";

const UNTAGGED = { _tag: "Untagged" } as const;
const sea = { _tag: "Tag", id: "sea" } as const;
const sky = { _tag: "Tag", id: "sky" } as const;

test("タグを選ぶと足し、もう一度選ぶと外す", () => {
  expect(toggleTag(undefined, sea)).toEqual(["sea"]);
  expect(toggleTag(["sea"], sky)).toEqual(["sea", "sky"]);
  expect(toggleTag(["sea", "sky"], sea)).toEqual(["sky"]);
});

test("タグ無しは、選んでいたタグと入れ替わり、もう一度選ぶと外れる", () => {
  expect(toggleTag(["sea"], UNTAGGED)).toBe("untagged");
  expect(toggleTag("untagged", UNTAGGED)).toEqual([]);
  expect(toggleTag("untagged", sea)).toEqual(["sea"]);
});

test("ID が「untagged」のタグを選んでも、タグ無しには切り替わらない", () => {
  expect(toggleTag(undefined, { _tag: "Tag", id: "untagged" })).toEqual([
    "untagged",
  ]);
});

test("タグ無しを選んでいるときは、選んでいるタグの ID が無い", () => {
  expect(selectedTagIds("untagged")).toEqual([]);
  expect(selectedTagIds(undefined)).toEqual([]);
  expect(selectedTagIds(["sea"])).toEqual(["sea"]);
});

test("「すべて」はタグで絞り込んでいないとき、タグ無しとタグはそれぞれを選んでいるときだけ選んでいる", () => {
  const all = { _tag: "All" } as const;

  expect([all, UNTAGGED, sea].map((it) => isSelected(undefined, it))).toEqual([
    true,
    false,
    false,
  ]);
  expect([all, UNTAGGED, sea].map((it) => isSelected("untagged", it))).toEqual([
    false,
    true,
    false,
  ]);
  expect([all, UNTAGGED, sea].map((it) => isSelected(["sea"], it))).toEqual([
    false,
    false,
    true,
  ]);
});

test("ID が「All」や「Untagged」のタグでも、固定の条件と key が重ならない", () => {
  const keys = [
    { _tag: "All" },
    UNTAGGED,
    { _tag: "Tag", id: "All" },
    { _tag: "Tag", id: "Untagged" },
  ] as const;

  expect(new Set(keys.map((key) => conditionKey(key))).size).toBe(keys.length);
});
