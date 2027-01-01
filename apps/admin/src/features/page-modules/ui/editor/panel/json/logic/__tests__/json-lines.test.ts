import { describe, expect, test } from "bun:test";

import {
  type JsonNode,
  JsonNote,
  toJsonLines,
} from "@/features/page-modules/ui/editor/panel/json/logic/json-lines";

const written = (value: JsonNode): string =>
  toJsonLines(value)
    .map(
      ({ depth, tokens }) =>
        "  ".repeat(depth) + tokens.map(({ text }) => text).join(""),
    )
    .join("\n");

describe("toJsonLines", () => {
  test("JSON.stringify で字下げしたときと同じ文字にする", () => {
    const value = {
      title: '引用符 " と\n改行',
      count: 3,
      shown: false,
      missing: null,
      sizes: [{ width: 640 }, { width: 1280 }],
      empty: { list: [], record: {} },
    };

    expect(written(value)).toBe(JSON.stringify(value, null, 2));
  });

  test("キー・文字列・ほかの値を、別の kind の token に分ける", () => {
    const [, title, count] = toJsonLines({ title: "紹介", count: 3 });

    expect(title?.tokens.slice(0, 3)).toEqual([
      { kind: "key", text: '"title"' },
      { kind: "mark", text: ": " },
      { kind: "text", text: '"紹介"' },
    ]);
    expect(count?.tokens[2]).toEqual({ kind: "literal", text: "3" });
  });

  test("値の代わりの文言は、JSON の記号とは別の kind にする", () => {
    const [line] = toJsonLines(new JsonNote("読み込み中"));

    expect(line?.tokens[0]).toEqual({ kind: "note", text: "読み込み中" });
  });

  test("値の代わりの文言は、引用符を付けずに、キーの後や並びの続きに書く", () => {
    expect(
      written({
        cover: new JsonNote("読み込み中"),
        notes: ["a", new JsonNote("… ほか2件")],
      }),
    ).toBe(
      '{\n  "cover": 読み込み中,\n  "notes": [\n    "a",\n    … ほか2件\n  ]\n}',
    );
  });
});
