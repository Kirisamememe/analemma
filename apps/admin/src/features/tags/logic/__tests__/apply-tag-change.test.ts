import { describe, expect, test } from "bun:test";

import {
  applyTagChange,
  tagTransitionName,
} from "@/features/tags/logic/apply-tag-change";
import type { Tag } from "@/queries/tags-query";

const makeTag = (tag: Omit<Tag, "thumbnailUrls">): Tag => ({
  ...tag,
  thumbnailUrls: [],
});

const PINNED_A = makeTag({ id: "a", name: "山", pinned: true, imageCount: 2 });
const PINNED_B = makeTag({ id: "b", name: "海", pinned: true, imageCount: 5 });

const REGULAR_HIGH = makeTag({
  id: "c",
  name: "街角",
  pinned: false,
  imageCount: 4,
});

const REGULAR_LOW = makeTag({
  id: "d",
  name: "プリント候補",
  pinned: false,
  imageCount: 0,
});

const TAGS = [PINNED_A, PINNED_B, REGULAR_HIGH, REGULAR_LOW];

describe("applyTagChange", () => {
  test("送信中の変更が無ければ元の配列をそのまま返す", () => {
    expect(applyTagChange(TAGS, undefined)).toBe(TAGS);
  });

  test("普通のタグを固定すると、固定タグの末尾へ移す", () => {
    const next = applyTagChange(TAGS, { kind: "pin", id: "d" });

    expect(next.map(({ id, pinned }) => ({ id, pinned }))).toEqual([
      { id: "a", pinned: true },
      { id: "b", pinned: true },
      { id: "d", pinned: true },
      { id: "c", pinned: false },
    ]);
  });

  test("すでに固定済みのタグや存在しない ID の固定は何も変えない", () => {
    expect(applyTagChange(TAGS, { kind: "pin", id: "a" })).toBe(TAGS);
    expect(applyTagChange(TAGS, { kind: "pin", id: "missing" })).toBe(TAGS);
  });

  test("固定タグを指定した順に並べ直し、普通のタグは後ろに残す", () => {
    const next = applyTagChange(TAGS, { kind: "reorder", tagIds: ["b", "a"] });

    expect(next.map(({ id }) => id)).toEqual(["b", "a", "c", "d"]);
  });

  test("View Transitions の名前は英字から始める", () => {
    expect(tagTransitionName("019b-test")).toBe("tag-019b-test");
  });
});
