import { expect, test } from "bun:test";

import type { TagUsageRow } from "@/features/images/reading/queries/tag-usage.query";
import { toTagUsageList } from "@/features/images/reading/to-tag-usage-list";

const first = "019b0000-0000-7000-8000-000000000001";
const second = "019b0000-0000-7000-8000-000000000002";

const row = (change: Partial<TagUsageRow>): TagUsageRow => ({
  id: first,
  name: "海",
  pinnedPosition: null,
  imageCount: 0,
  imageId: null,
  width: null,
  ...change,
});

test("同じタグの行をまとめて行の順にサムネイルを並べ、画像が無いタグはサムネイルを空にして行の順を保つ", () => {
  const image = "019b0000-0000-7000-8000-0000000000aa";
  const other = "019b0000-0000-7000-8000-0000000000bb";

  expect(
    toTagUsageList([
      row({
        id: second,
        name: "空",
        pinnedPosition: 0,
        imageCount: 2,
        imageId: image,
        width: 640,
      }),
      row({
        id: second,
        name: "空",
        pinnedPosition: 0,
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
      pinned: true,
      imageCount: 2,
      thumbnailUrls: [`/media/${image}/640.avif`, `/media/${other}/320.avif`],
    },
    { id: first, name: "海", pinned: false, imageCount: 0, thumbnailUrls: [] },
  ]);
});
