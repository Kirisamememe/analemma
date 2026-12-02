import { expect, test } from "bun:test";

import {
  clearImageFilter,
  normalizeImageFilter,
  updateImageFilter,
} from "@/components/images/filters/logic/image-filter";
import type { ImageListOptions } from "@/queries/images-query";

const sea = "019b0000-0000-7000-8000-00000000000a";
const sky = "019b0000-0000-7000-8000-00000000000b";

test("タグ ID は小文字・重複排除・昇順に揃え、既定の条件は省く", () => {
  expect(
    normalizeImageFilter({
      tags: [sky.toUpperCase(), sea, sky],
      match: "any",
      order: "added",
    }),
  ).toEqual({ tags: [sea, sky] });

  expect(normalizeImageFilter({ tags: [] })).toEqual({});
});

test("タグを個別に外す間は一致条件を保ち、タグ無しや解除では既定に戻す", () => {
  const withAll: ImageListOptions = {
    tags: [sea, sky],
    match: "all",
    order: "title",
  };

  expect(
    updateImageFilter(withAll, (current) => ({ ...current, tags: [sea] })),
  ).toEqual({ tags: [sea], match: "all", order: "title" });

  expect(
    updateImageFilter(withAll, (current) => ({ ...current, tags: "untagged" })),
  ).toEqual({ tags: "untagged", order: "title" });

  expect(clearImageFilter(withAll)).toEqual({ order: "title" });
});

test("正規化した結果が同じなら、元の参照をそのまま返す", () => {
  const initial: ImageListOptions = {};

  expect(clearImageFilter(initial)).toBe(initial);
  expect(updateImageFilter(initial, () => ({ order: "added" }))).toBe(initial);

  const filtered: ImageListOptions = {
    tags: [sea, sky],
    match: "all",
    order: "title",
  };

  expect(
    updateImageFilter(filtered, (current) => ({
      ...current,
      tags: [sky, sea],
    })),
  ).toBe(filtered);

  const sortedOnly: ImageListOptions = { order: "title" };

  expect(clearImageFilter(sortedOnly)).toBe(sortedOnly);
});
