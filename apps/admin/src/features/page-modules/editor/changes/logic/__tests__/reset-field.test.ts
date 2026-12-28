import { describe, expect, test } from "bun:test";

import {
  contentPathOf,
  isPageField,
  resetContent,
} from "@/features/page-modules/editor/changes/logic/reset-field";
import type { EditorValues } from "@/features/page-modules/editor/logic/flat-content";

const saved: EditorValues = {
  slug: "about",
  title: "紹介",
  content: { lead: "前", "rows/a/name": "A", "rows/b/name": "B" },
  items: { rows: ["a", "b"], "rows/a/links": [] },
};

test("contentPathOf は、中身の中の場所だけを返す", () => {
  expect(contentPathOf("content.rows/a/name")).toBe("rows/a/name");
});

describe("resetContent", () => {
  test("1つのフィールドだけを戻し、ほかの変更を残す", () => {
    const current = {
      ...saved,
      content: { ...saved.content, lead: "後", "rows/a/name": "C" },
    };

    expect(resetContent("content.lead", { saved, current })).toEqual({
      content: { ...saved.content, "rows/a/name": "C" },
      items: saved.items,
    });
  });

  test("repeat は、足した要素の値を消し、外した要素と中の変更を戻す", () => {
    const current = {
      ...saved,
      content: { lead: "後", "rows/a/name": "C", "rows/c/name": "新" },
      items: {
        rows: ["c", "a"],
        "rows/a/links": ["x"],
        "rows/c/links": ["y"],
      },
    };

    expect(resetContent("content.rows", { saved, current })).toEqual({
      content: { ...saved.content, lead: "後" },
      items: saved.items,
    });
  });

  test("名前の先頭が同じだけの場所は変えない", () => {
    const current = {
      ...saved,
      content: { ...saved.content, rowsNote: "残す" },
    };

    expect(
      resetContent("content.rows", { saved, current }).content["rowsNote"],
    ).toBe("残す");
  });
});

test("slug とタイトルだけを、中身と区別する", () => {
  expect(
    ["slug", "title", "content.title"].map((name) => isPageField(name)),
  ).toEqual([true, true, false]);
});
