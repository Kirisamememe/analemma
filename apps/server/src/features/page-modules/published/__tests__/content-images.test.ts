import { describe, expect, test } from "bun:test";

import { readKindFields } from "@/features/kinds/read-kind-fields";
import {
  collectContentImageIds,
  resolveContentImages,
} from "@/features/page-modules/published/content-images";

const fields = readKindFields([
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
]);

describe("collectContentImageIds", () => {
  test("入れ子を含む画像 ID を小文字・重複無しで集め、他の型は無視すること", () => {
    const id = "0195A000-0000-7000-8000-000000000001";
    const second = "0195a000-0000-7000-8000-000000000002";

    expect(
      collectContentImageIds(fields, {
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
      fields,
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
