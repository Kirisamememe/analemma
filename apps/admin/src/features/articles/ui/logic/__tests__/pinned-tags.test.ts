import { describe, expect, test } from "bun:test";

import { splitPinnedTags } from "../pinned-tags";

const notes = { id: "t1", name: "Notes" };
const travel = { id: "t2", name: "Travel" };
const film = { id: "t3", name: "Film" };
const daily = { id: "t4", name: "Daily" };

describe("splitPinnedTags", () => {
  test("固定タグの ID の集合で分け、どちらも記事に付けた並びを保つ", () => {
    expect(
      splitPinnedTags([travel, notes, film, daily], new Set(["t1", "t2"])),
    ).toEqual({ pinned: [travel, notes], others: [film, daily] });
  });

  test("固定タグが無ければ、すべて普通のタグにする", () => {
    expect(splitPinnedTags([film, daily], new Set())).toEqual({
      pinned: [],
      others: [film, daily],
    });
  });
});
