import { expect, test } from "bun:test";

import { createImageRoutes } from "../../create-image-routes";
import { browseNeighbors, imageCounts, imagePage } from "../image-browse";

test("fake の一覧も同じ撮影日時を ID で並べ、撮影日時無しを末尾にして次のページと前後の行き先を揃える", () => {
  const images = createImageRoutes([
    { title: "無し" },
    { title: "同日1", takenAt: "2025-05-02T10:00:00" },
    { title: "同日2", takenAt: "2025-05-02T10:00:00", status: "unreadable" },
  ]).images();

  const first = imagePage(images, { order: "taken", limit: 1 });
  const [image] = first.images;

  if (image === undefined || first.nextCursor === null) {
    throw new Error("画像が必要です");
  }

  const second = imagePage(images, {
    order: "taken",
    cursor: first.nextCursor,
    limit: 1,
  });

  if (second.nextCursor === null) {
    throw new Error("次の cursor が必要です");
  }

  const third = imagePage(images, {
    order: "taken",
    cursor: second.nextCursor,
    limit: 1,
  });

  expect(third.images.map(({ title }) => title)).toEqual(["無し"]);
  expect(third.nextCursor).toBeNull();
  expect(browseNeighbors(images, { id: image.id, order: "taken" })).toEqual({
    output: { previous: null, next: second.images[0]?.id ?? null },
  });
  expect(imageCounts(images, { tags: "untagged" }).byStatus).toEqual([
    { status: "published", count: 2 },
    { status: "failed", count: 1 },
  ]);
});
