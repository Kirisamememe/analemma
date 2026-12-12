import { describe, expect, test } from "bun:test";

import { readStoredFieldShapes } from "@/features/kinds/read-kind-fields";
import {
  collectContentImageIds,
  resolveContentImages,
} from "@/features/page-modules/published/content-images";

const shapes = readStoredFieldShapes([
  { type: "image", key: "cover" },
  { type: "text", key: "note" },
  {
    type: "group",
    key: "album",
    fields: [
      {
        type: "repeat",
        key: "pages",
        fields: [{ type: "image", key: "photo" }],
      },
    ],
  },
]);

describe("collectContentImageIds", () => {
  test("入れ子を含む画像 ID を小文字・重複無しで集め、他の型は無視すること", () => {
    const id = "0195A000-0000-7000-8000-000000000001";
    const second = "0195a000-0000-7000-8000-000000000002";

    expect(
      collectContentImageIds(shapes, {
        cover: id,
        note: "0195a000-0000-7000-8000-000000000099",
        album: { pages: [{ photo: id.toLowerCase() }, { photo: second }] },
      }),
    ).toEqual([id.toLowerCase(), second]);
  });
});

describe("resolveContentImages", () => {
  test("元のオブジェクトや配列を書き換えずに画像項目だけを置き換えること", () => {
    const id = "0195a000-0000-7000-8000-000000000001";
    const pageItem = { photo: id.toUpperCase(), extra: "keep" };

    const content = {
      cover: id,
      note: id,
      album: { pages: [pageItem] },
    };

    const resolved = resolveContentImages({
      fields: shapes,
      content,
      resolve: () => ({ available: false }),
    });

    expect(resolved).toEqual({
      cover: { available: false },
      note: id,
      album: { pages: [{ photo: { available: false }, extra: "keep" }] },
    });
    expect(content.cover).toBe(id);
    expect(pageItem.photo).toBe(id.toUpperCase());
  });
});
