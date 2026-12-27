import { expect, test } from "bun:test";

import { readKindFields } from "@/features/kinds/read-kind-fields";
import { toPublishedPageModule } from "@/features/published-page/to-published-page-module";

test("入れ子の画像だけを公開用の値に置き換え、ページモジュールの行には保存した ID を残すこと", () => {
  const id = crypto.randomUUID();
  const now = new Date("2026-01-01T00:00:00.000Z");
  const content = { items: [{ listed: true, photo: id, note: id }] };

  const page = {
    id,
    kind: "gallery",
    slug: "sea",
    title: "海",
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
  };

  const fields = readKindFields([
    {
      type: "repeat",
      key: "items",
      label: "作品",
      fields: [
        { type: "boolean", key: "listed", label: "表示" },
        { type: "image", key: "photo", label: "写真" },
      ],
    },
  ]);

  const published = toPublishedPageModule(
    { page, fields, content },
    {
      collected: [],
      listedIn: new Map(),
      images: [],
      origin: "https://cms.example.com",
    },
  );

  expect(published.content).toEqual({
    items: [{ listed: true, photo: { available: false }, note: id }],
  });
  expect(content.items[0]?.photo).toBe(id);
});
