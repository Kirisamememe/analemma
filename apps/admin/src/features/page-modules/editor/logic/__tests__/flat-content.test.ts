import { expect, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import { createContentForm } from "@/features/page-modules/content-form";
import {
  flattenContent,
  restoreContent,
} from "@/features/page-modules/editor/logic/flat-content";
import { toPageModuleContent } from "@/features/page-modules/logic/to-page-module-content";

const name = { key: "name", label: "名前", type: "text" };

const fields = fieldDefinitions.parse([
  { key: "hero", label: "紹介", type: "group", fields: [name] },
  { key: "rows", label: "行", type: "repeat", fields: [name] },
]);

test("各段の定義に無いキーを保ち、現在の並びにある要素の値だけを送る", () => {
  const form = createContentForm(fields, {
    old: 1,
    hero: { other: false },
    rows: [
      { name: "A", extra: 1 },
      { name: "B", extra: 2 },
      { name: "C", extra: 3 },
    ],
  });

  const flat = flattenContent(form);
  const [first, , last] = flat.items["rows"] ?? [];

  if (first === undefined || last === undefined) {
    throw new Error("行が足りません");
  }

  flat.items["rows"] = [last, "new", first];
  flat.content["rows/new/name"] = "追加";
  flat.content[`rows/${last}/name`] = "変更";
  expect(toPageModuleContent(fields, restoreContent(fields, flat))).toEqual({
    old: 1,
    hero: { other: false },
    rows: [
      { name: "変更", extra: 3 },
      { name: "追加" },
      { name: "A", extra: 1 },
    ],
  });
});
