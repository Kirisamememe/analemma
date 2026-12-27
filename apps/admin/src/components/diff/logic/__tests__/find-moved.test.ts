import { expect, test } from "bun:test";

import { findMoved } from "@/components/text-diff/logic/find-moved";

const moved = (before: string, after: string) =>
  findMoved({ before: before.split(""), after: after.split("") }).join("");

test("動かした要素だけを返し、つられて位置が変わった要素は返さない", () => {
  expect(moved("abcd", "dabc")).toBe("d");
  expect(moved("abcd", "bcda")).toBe("a");
  expect(moved("abc", "abc")).toBe("");
});
