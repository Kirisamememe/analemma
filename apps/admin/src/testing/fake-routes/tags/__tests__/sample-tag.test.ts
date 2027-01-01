import { expect, test } from "bun:test";

import { tagId } from "@analemma/contract";

import { sampleTag } from "../sample-tag";

test("名前を持つタグに、作った順に大きくなる UUID を付ける", () => {
  const tags = ["山", "海"].map((name) => sampleTag(name));

  expect(tags.map(({ name }) => name)).toEqual(["山", "海"]);
  expect(tags.every(({ id }) => tagId.safeParse(id).success)).toBe(true);
  expect(tags.toSorted((a, b) => (a.id < b.id ? -1 : 1))).toEqual(tags);
});
