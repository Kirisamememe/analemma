import { expect, test } from "bun:test";

import { collectContentReferences } from "@/features/kinds/content-references";
import { readKindFields } from "@/features/kinds/read-kind-fields";

const FIRST = "0195a000-0000-7000-8000-000000000001";
const SECOND = "0195a000-0000-7000-8000-000000000002";
const OTHER = "0195a000-0000-7000-8000-000000000099";

const photo = { type: "image", key: "photo", label: "写真" } as const;

const fields = readKindFields([
  { type: "text", key: "note", label: "メモ" },
  photo,
  {
    type: "group",
    key: "album",
    label: "アルバム",
    fields: [
      { type: "repeat", key: "pages", label: "ページ", fields: [photo] },
    ],
  },
]);

test("入れ子を含む画像の ID を、小文字・重複無しで集めること", () => {
  expect(
    collectContentReferences(fields, {
      note: OTHER,
      photo: FIRST.toUpperCase(),
      album: { pages: [{ photo: FIRST }, { photo: SECOND }] },
    }),
  ).toEqual({ imageIds: [FIRST, SECOND] });
});

test("定義から消えた項目に残る ID と、定義と食い違う形の値は集めないこと", () => {
  expect(
    collectContentReferences(fields, {
      retired: OTHER,
      photo: [OTHER],
      album: { pages: { photo: OTHER } },
    }),
  ).toEqual({ imageIds: [] });
});
