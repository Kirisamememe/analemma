import { expect, test } from "bun:test";

import { sortTags } from "../sort-tags";

test("固定タグは元の順のまま前に、普通のタグは件数の多い順、同数なら ID の昇順に並べる", () => {
  const tags = [
    { id: "f", pinned: false, count: 5 },
    { id: "b", pinned: true, count: 0 },
    { id: "e", pinned: false, count: 1 },
    { id: "a", pinned: true, count: 9 },
    { id: "d", pinned: false, count: 5 },
  ];

  expect(sortTags(tags, ({ count }) => count).map(({ id }) => id)).toEqual([
    "b",
    "a",
    "d",
    "f",
    "e",
  ]);
});
