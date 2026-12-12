import { describe, expect, test } from "bun:test";

import { readStoredFieldShapes } from "@/features/kinds/read-kind-fields";

describe("readStoredFieldShapes", () => {
  test("旧仕様の optional 付き boolean を含む定義からキー・型・入れ子構造を取り出せること", () => {
    const shapes = readStoredFieldShapes([
      { type: "boolean", key: "listed", label: "表示", optional: false },
      { type: "image", key: "cover", label: "表紙" },
      {
        type: "group",
        key: "album",
        label: "アルバム",
        fields: [
          {
            type: "repeat",
            key: "items",
            label: "項目",
            fields: [{ type: "text", key: "caption", label: "説明" }],
          },
        ],
      },
    ]);

    expect(shapes).toEqual([
      { type: "boolean", key: "listed" },
      { type: "image", key: "cover" },
      {
        type: "group",
        key: "album",
        fields: [
          {
            type: "repeat",
            key: "items",
            fields: [{ type: "text", key: "caption" }],
          },
        ],
      },
    ]);
  });

  test("配列でない値・未知の型・入れ子の欠損を例外で断ること", () => {
    expect(() => readStoredFieldShapes("not-an-array")).toThrow(TypeError);
    expect(() => readStoredFieldShapes([null])).toThrow(TypeError);
    expect(() =>
      readStoredFieldShapes([{ type: "unknown", key: "x" }]),
    ).toThrow(TypeError);
    expect(() =>
      readStoredFieldShapes([{ type: "group", key: "g", fields: "bad" }]),
    ).toThrow(TypeError);
  });
});
