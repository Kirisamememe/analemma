import { expect, test } from "bun:test";

import { collectContentReferences } from "@/features/kinds/content-references";
import { readKindFields } from "@/features/kinds/read-kind-fields";

const FIRST = "0195a000-0000-7000-8000-000000000001";
const SECOND = "0195a000-0000-7000-8000-000000000002";
const OTHER = "0195a000-0000-7000-8000-000000000099";

const nested = [
  { type: "image", key: "photo", label: "写真" },
  { type: "articleCollection", key: "notes", label: "手記", optional: true },
] as const;

const fields = readKindFields([
  { type: "text", key: "note", label: "メモ" },
  ...nested,
  {
    type: "group",
    key: "album",
    label: "アルバム",
    fields: [
      { type: "repeat", key: "pages", label: "ページ", fields: [...nested] },
    ],
  },
]);

test("入れ子を含む画像とタグの ID を、型ごとに小文字・重複無しで集めること", () => {
  expect(
    collectContentReferences(fields, {
      note: OTHER,
      photo: FIRST.toUpperCase(),
      notes: SECOND.toUpperCase(),
      album: {
        pages: [
          { photo: FIRST, notes: SECOND },
          { photo: SECOND, notes: FIRST },
        ],
      },
    }),
  ).toEqual({
    imageIds: [FIRST, SECOND],
    collectionTagIds: [SECOND, FIRST],
  });
});

test("定義から消えた項目に残る ID と、定義と食い違う形の値は集めないこと", () => {
  expect(
    collectContentReferences(fields, {
      retired: OTHER,
      photo: null,
      notes: [OTHER],
      album: { pages: { notes: OTHER } },
    }),
  ).toEqual({ imageIds: [], collectionTagIds: [] });
});
