import { describe, expect, test } from "bun:test";

import { diffText } from "@analemma/ui/patterns/diff/logic/diff-text";

const SIGNS = {
  Removed: "- ",
  Added: "+ ",
  Same: "  ",
  RemovedEmpty: "- (空)",
  AddedEmpty: "+ (空)",
  Skipped: "⋯",
};

const show = (before: string, after: string) =>
  diffText({ before, after }).map(
    (line) =>
      SIGNS[line._tag] +
      ("parts" in line ? line.parts.map(({ text }) => text).join("") : ""),
  );

const manyLines = (word: string) =>
  Array.from(
    { length: 2100 },
    (_, index) => `${word}の${String(index)}行目です。`,
  ).join("\n");

describe("diffText", () => {
  test("変えた行と、その前後の1行だけを残し、間を省く", () => {
    expect(show("1\n2\n3\n4\n5\n6\n7", "1\n2\n3\nよん\n5\n6\n7")).toEqual([
      "⋯",
      "  3",
      "- 4",
      "+ よん",
      "  5",
      "⋯",
    ]);
  });

  test("離れた2か所の変更の間も省く", () => {
    expect(show("a\n1\n2\n3\nb", "A\n1\n2\n3\nB")).toEqual([
      "- a",
      "+ A",
      "  1",
      "⋯",
      "  3",
      "- b",
      "+ B",
    ]);
  });

  test("足した行と消した行を、空の行も含めて示す", () => {
    expect(show("1\n2", "1\n\n2")).toEqual(["  1", "+ ", "  2"]);
    expect(show("1\n\n2", "1\n2")).toEqual(["  1", "- ", "  2"]);
  });

  test("空だった値と空にした値を、空の行と区別する", () => {
    expect(show("", "本文")).toEqual(["- (空)", "+ 本文"]);
    expect(show("1\n2", "")).toEqual(["- 1", "- 2", "+ (空)"]);
  });

  test("書き直した行が多すぎるときは、文字で比べずに全体の置き換えとして示す", () => {
    const lines = diffText({ before: manyLines("前"), after: manyLines("後") });

    expect(lines.map(({ _tag }) => _tag)).toEqual([
      ...Array.from({ length: 2100 }, () => "Removed" as const),
      ...Array.from({ length: 2100 }, () => "Added" as const),
    ]);
    expect(
      lines.some(
        (line) =>
          "parts" in line && line.parts.some(({ isMarked }) => isMarked),
      ),
    ).toBe(false);
  });

  test("置き換えた行は、対の行と比べて違う文字を示す", () => {
    expect(
      diffText({ before: "更新は月1回", after: "更新は月2回" }),
    ).toMatchObject([
      {
        _tag: "Removed",
        parts: [
          { text: "更新は月", isMarked: false },
          { text: "1", isMarked: true },
          { text: "回", isMarked: false },
        ],
      },
      {
        _tag: "Added",
        parts: [
          { text: "更新は月", isMarked: false },
          { text: "2", isMarked: true },
          { text: "回", isMarked: false },
        ],
      },
    ]);
  });
});
