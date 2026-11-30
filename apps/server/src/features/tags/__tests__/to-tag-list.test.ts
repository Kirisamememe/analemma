import { expect, test } from "bun:test";

import type { TagListRow } from "@/features/tags/queries/list-tags.query";
import { toTagList } from "@/features/tags/to-tag-list";

const first = "019b0000-0000-7000-8000-000000000001";
const second = "019b0000-0000-7000-8000-000000000002";
const third = "019b0000-0000-7000-8000-000000000003";

const row = (change: Partial<TagListRow>): TagListRow => ({
  id: first,
  name: "海",
  pinnedPosition: null,
  imageCount: 0,
  imageId: null,
  width: null,
  ...change,
});

test("固定の順番を持つタグだけを固定タグとして返し、順番が0でも固定タグとする", () => {
  const { tags } = toTagList([
    row({ id: first, pinnedPosition: 0 }),
    row({ id: second, pinnedPosition: 3 }),
    row({ id: third, pinnedPosition: null }),
  ]);

  expect(tags.map(({ pinned }) => pinned)).toEqual([true, true, false]);
});

test("同じタグの行をまとめて行の順にサムネイルを並べ、画像が無いタグはサムネイルを空にして行の順を保つ", () => {
  const image = "019b0000-0000-7000-8000-0000000000aa";
  const other = "019b0000-0000-7000-8000-0000000000bb";

  expect(
    toTagList([
      row({
        id: second,
        name: "空",
        imageCount: 2,
        imageId: image,
        width: 640,
      }),
      row({
        id: second,
        name: "空",
        imageCount: 2,
        imageId: other,
        width: 320,
      }),
      row({ id: first, name: "海" }),
    ]).tags,
  ).toEqual([
    {
      id: second,
      name: "空",
      pinned: false,
      imageCount: 2,
      thumbnailUrls: [`/media/${image}/640.avif`, `/media/${other}/320.avif`],
    },
    { id: first, name: "海", pinned: false, imageCount: 0, thumbnailUrls: [] },
  ]);
});
