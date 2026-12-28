import { expect, test } from "bun:test";

import { findMovedItems } from "@/features/page-modules/editor/changes/logic/moved-items";

const moved = (before: string, after: string) =>
  findMovedItems({ before: before.split(""), after: after.split("") }).join("");

test("動かした要素だけを選び、つられて位置が変わった要素は選ばない", () => {
  expect(moved("abcd", "dabc")).toBe("d");
  expect(moved("abcd", "bcda")).toBe("a");
  expect(moved("abc", "abc")).toBe("");
});

test("ほかの要素を足したり消したりしただけなら、何も選ばない", () => {
  expect(moved("abc", "bc")).toBe("");
  expect(moved("abc", "xabyc")).toBe("");
});

test("どちらを動かしたとも言えるときは、位置の変わった要素を選ぶ", () => {
  expect(moved("abc", "cb")).toBe("c");
  expect(moved("ab", "xba")).toBe("a");
});
