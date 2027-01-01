import { expect, test } from "bun:test";

import { fieldDefinitions } from "../../kinds/field-definition";
import { resolveContent } from "../resolve-content";

test("元のオブジェクトや配列を書き換えずに、画像と記事コレクションのフィールドだけを置き換えること", () => {
  const id = "0195a000-0000-7000-8000-000000000001";

  const pageItem = {
    photo: id.toUpperCase(),
    notes: id.toUpperCase(),
    extra: "keep",
  };

  const content = { cover: id, note: id, album: { pages: [pageItem] } };

  const asked: string[] = [];

  const resolved = resolveContent<Record<"available", boolean> | string[]>({
    fields: fieldDefinitions.parse([
      { type: "image", key: "cover", label: "表紙" },
      { type: "text", key: "note", label: "メモ" },
      {
        type: "group",
        key: "album",
        label: "アルバム",
        fields: [
          {
            type: "repeat",
            key: "pages",
            label: "ページ",
            fields: [
              { type: "image", key: "photo", label: "写真" },
              { type: "articleCollection", key: "notes", label: "手記" },
            ],
          },
        ],
      },
    ]),
    content,
    resolvers: {
      image: (imageId) => {
        asked.push(imageId);

        return { available: false };
      },
      articleCollection: (tagId) => {
        asked.push(tagId);

        return [];
      },
    },
  });

  expect(resolved).toEqual({
    cover: { available: false },
    note: id,
    album: {
      pages: [{ photo: { available: false }, notes: [], extra: "keep" }],
    },
  });
  expect(asked).toEqual([id, id, id]);
  expect(content.cover).toBe(id);
  expect(pageItem.photo).toBe(id.toUpperCase());
});
