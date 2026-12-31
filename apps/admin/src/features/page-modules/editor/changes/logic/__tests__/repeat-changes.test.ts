import { describe, expect, test } from "bun:test";

import type { FieldDefinition } from "@analemma/contract";

import { collectRepeatChanges } from "@/features/page-modules/editor/changes/logic/repeat-changes";
import type { EditorValues } from "@/features/page-modules/editor/logic/flat-content";

const definition = {
  type: "repeat",
  key: "rows",
  label: "行",
  optional: false,
  fields: [
    { type: "number", key: "count", label: "数", optional: true },
    { type: "text", key: "name", label: "名前", optional: false },
  ],
} satisfies FieldDefinition;

const valuesOf = (names: Record<string, string>): EditorValues => ({
  slug: "about",
  title: "紹介",
  content: Object.fromEntries(
    Object.entries(names).map(([id, name]) => [`rows/${id}/name`, name]),
  ),
  items: { rows: Object.keys(names) },
});

const saved = valuesOf({ a: "A", b: "B", c: "C" });

const changesTo = (names: Record<string, string>) => {
  const { items, fields } = collectRepeatChanges(
    { definition, path: "rows", steps: [] },
    { saved, current: valuesOf(names) },
  );

  return {
    items: items.map((item) => [
      item._tag,
      item.position,
      item._tag === "Moved" ? item.to : undefined,
      item.summary,
    ]),
    fields: fields.map(({ name }) => name),
  };
};

describe("collectRepeatChanges", () => {
  test("消した要素は保存したときの位置で、足した要素は今の位置で示す", () => {
    expect(changesTo({ a: "A", c: "C", d: "1行目\n2行目" })).toEqual({
      items: [
        ["Removed", 2, undefined, "B"],
        ["Added", 3, undefined, "1行目"],
      ],
      fields: [],
    });
  });

  test("1つだけ動かしたら、動かした要素だけを示す", () => {
    expect(changesTo({ c: "C", a: "A", b: "B" }).items).toEqual([
      ["Moved", 3, 1, "C"],
    ]);
  });

  test("消すのと並べ替えを同時にしても、位置の変わった要素を動かしたとする", () => {
    expect(changesTo({ c: "C", b: "B" }).items).toEqual([
      ["Removed", 1, undefined, "A"],
      ["Moved", 3, 1, "C"],
    ]);
  });

  test("残した要素の中の変更を、別に返す", () => {
    expect(changesTo({ b: "B2", a: "A" }).fields).toEqual([
      "content.rows/b/name",
    ]);
  });

  test("文字を入力していない要素では、見分けるための文字列を空にする", () => {
    expect(changesTo({ a: "A", b: "B", c: "C", d: "" }).items).toEqual([
      ["Added", 4, undefined, ""],
    ]);
  });
});
