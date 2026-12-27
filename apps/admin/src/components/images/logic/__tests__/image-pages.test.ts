import { expect, test } from "bun:test";

import { previewImagesPage } from "../image-pages";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";

test("仮表示でもタグと状態の両方で絞り、変換失敗には読み取り失敗と変換の中断を含める", () => {
  const tags = [{ id: "019b0000-0000-7000-8000-00000000000a", name: "海" }];

  const server = createImageRoutes([
    { title: "港", tags },
    { title: "浜", status: "unreadable", tags },
    { title: "岬", status: "interrupted", tags },
    { title: "月", status: "interrupted" },
  ]);

  const preview = previewImagesPage(
    [{ images: [...server.images()], nextCursor: null }],
    { tags: tags.map(({ id }) => id), statuses: ["failed"] },
  );

  expect(preview?.images.map(({ title }) => title)).toEqual(["浜", "岬"]);
});
