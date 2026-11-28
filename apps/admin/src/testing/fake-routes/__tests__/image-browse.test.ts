import { expect, test } from "bun:test";

import { createImageRoutes } from "../create-image-routes";
import { browseNeighbors, imageCounts, imagePage } from "../image-browse";

test("作り物の一覧も同じタイトルを ID で並べ、次のページと前後の行き先を揃える", () => {
  const images = createImageRoutes([
    { title: "海10" },
    { title: "海2" },
    { title: "海2", status: "unreadable" },
  ]).images();

  const first = imagePage(images, { order: "title", limit: 1 });
  const [photo] = first.images;

  if (photo === undefined || first.nextCursor === null) {
    throw new Error("画像が必要です");
  }

  const next = imagePage(images, {
    order: "title",
    cursor: first.nextCursor,
    limit: 1,
  });

  expect(browseNeighbors(images, { id: photo.id, order: "title" })).toEqual({
    output: { previous: null, next: next.images[0]?.id ?? null },
  });
  expect(imageCounts(images, { tags: "untagged" }).byStatus).toEqual([
    { status: "published", count: 2 },
    { status: "failed", count: 1 },
  ]);
});
