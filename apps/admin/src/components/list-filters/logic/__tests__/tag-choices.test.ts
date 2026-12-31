import { expect, test } from "bun:test";

import {
  countTags,
  tagChoices,
  tagConditions,
  UNTAGGED,
} from "@/components/list-filters/logic/tag-choices";
import type { TagSelection } from "@/components/list-filters/logic/tag-selection";

const sea = { id: "sea", name: "海", pinned: true, count: 2 };
const sky = { id: "sky", name: "空", pinned: false, count: 0 };

const shownConditions = (selected: TagSelection) =>
  tagChoices({
    tags: tagConditions([sea, sky]),
    untagged: { name: "タグなし", count: 0 },
    selected,
  }).map(({ condition }) => condition);

test("タグ無しに続けて渡した順にタグを並べ、選んでいるタグを選択済みにする", () => {
  expect(
    tagChoices({
      tags: tagConditions([sea, { ...sky, count: 1 }]),
      untagged: { name: "タグなし", count: 3 },
      selected: ["sky"],
    }),
  ).toEqual([
    {
      condition: { _tag: "Untagged" },
      name: "タグなし",
      pinned: false,
      count: 3,
      selected: false,
    },
    {
      condition: { _tag: "Tag", id: "sea" },
      name: "海",
      pinned: true,
      count: 2,
      selected: false,
    },
    {
      condition: { _tag: "Tag", id: "sky" },
      name: "空",
      pinned: false,
      count: 1,
      selected: true,
    },
  ]);
});

test("タグ無しは0件でも残し、0件のタグは選んでいる間だけ残す", () => {
  expect(shownConditions(undefined)).toEqual([
    { _tag: "Untagged" },
    { _tag: "Tag", id: "sea" },
  ]);
  expect(shownConditions("untagged")).toEqual([
    { _tag: "Untagged" },
    { _tag: "Tag", id: "sea" },
  ]);
  expect(shownConditions(["sky"])).toEqual([
    { _tag: "Untagged" },
    { _tag: "Tag", id: "sea" },
    { _tag: "Tag", id: "sky" },
  ]);
});

test("選び直しても、条件はタグを読んだときのものを使い続ける", () => {
  const tags = tagConditions([sea]);
  const untagged = { name: "タグなし", count: 1 };
  const before = tagChoices({ tags, untagged, selected: undefined });
  const after = tagChoices({ tags, untagged, selected: ["sea"] });

  expect(after.map(({ condition }) => condition)).toEqual(
    before.map(({ condition }) => condition),
  );
  expect(after[0]?.condition).toBe(UNTAGGED);
  expect(after[1]?.condition).toBe(tags[0]?.condition);
});

test("件数を添えて多い順に並べ、件数の無いタグは0件にし、固定タグは元の順のまま前に出す", () => {
  expect(
    countTags(
      [
        { id: "b", name: "固定2", pinned: true },
        { id: "a", name: "固定1", pinned: true },
        { id: "c", name: "写真", pinned: false },
        { id: "d", name: "旅", pinned: false },
      ],
      new Map([
        ["a", 9],
        ["d", 2],
      ]),
    ).map(({ name, count }) => [name, count]),
  ).toEqual([
    ["固定2", 0],
    ["固定1", 9],
    ["旅", 2],
    ["写真", 0],
  ]);
});
