import { expect, test } from "bun:test";

import {
  toPublishedPageModule,
  toPublishedSummary,
} from "@/features/page-modules/published/to-published-page-module";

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
    content,
  };

  const fields = [
    {
      type: "repeat",
      key: "items",
      label: "作品",
      fields: [
        { type: "boolean", key: "listed", label: "表示", optional: true },
        { type: "image", key: "photo", label: "写真" },
      ],
    },
  ];

  const published = toPublishedPageModule(
    { page, fields },
    { images: [], origin: "https://cms.example.com" },
  );

  expect(published.content).toEqual({
    items: [{ listed: true, photo: { available: false }, note: id }],
  });
  expect(page.content.items[0]?.photo).toBe(id);
});

test("公開していないページモジュールは公開 API の形にせず失敗すること", () => {
  const now = new Date("2026-01-01T00:00:00.000Z");

  expect(() =>
    toPublishedSummary({
      id: crypto.randomUUID(),
      kind: "gallery",
      slug: "sea",
      title: "海",
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
    }),
  ).toThrow("公開していないページモジュールを公開 API で返そうとした");
});
