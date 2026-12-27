import { expect, test } from "bun:test";

import { readKindFields } from "@/features/kinds/read-kind-fields";
import { resolveContent } from "@/features/page-modules/published/resolve-content";

test("元のオブジェクトや配列を書き換えずに、画像の項目だけを置き換えること", () => {
  const id = "0195a000-0000-7000-8000-000000000001";

  const pageItem = { photo: id.toUpperCase(), extra: "keep" };

  const content = { cover: id, note: id, album: { pages: [pageItem] } };

  const asked: string[] = [];

  const resolved = resolveContent({
    fields: readKindFields([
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
            fields: [{ type: "image", key: "photo", label: "写真" }],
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
    },
  });

  expect(resolved).toEqual({
    cover: { available: false },
    note: id,
    album: {
      pages: [{ photo: { available: false }, extra: "keep" }],
    },
  });
  expect(asked).toEqual([id, id]);
  expect(content.cover).toBe(id);
  expect(pageItem.photo).toBe(id.toUpperCase());
});
