import { expect, test } from "bun:test";

import { summaryParts } from "../summary-parts";

const published = { id: "published", label: "公開中", detail: "2" };
const failed = { id: "failed", label: "変換失敗", detail: "1" };
const match = { id: "match", label: "すべてのタグを含む" };

test("途中の状態が消えるときは、直前の件数と区切り線を元の位置で閉じる", () => {
  const parts = summaryParts([published, failed, match], [published, match]);

  expect(parts.map(({ item, exiting }) => [item?.label, exiting])).toEqual([
    ["公開中", false],
    [undefined, false],
    ["変換失敗", true],
    [undefined, true],
    ["すべてのタグを含む", false],
  ]);
});

test("先頭の状態が消えるときは次の状態の前の区切り線も閉じる", () => {
  const parts = summaryParts([published, failed], [failed]);

  expect(parts.map(({ exiting }) => exiting)).toEqual([true, true, false]);
});

test("先頭の状態が増えて末尾の状態が消えても、動きの前後で条件と区切り線の順を保つ", () => {
  const unpublished = { id: "unpublished", label: "非公開" };
  const parts = summaryParts([unpublished, failed], [published, unpublished]);

  expect(
    parts.filter(({ entering }) => !entering).map(({ item }) => item),
  ).toEqual([unpublished, undefined, failed]);
  expect(
    parts.filter(({ exiting }) => !exiting).map(({ item }) => item),
  ).toEqual([published, undefined, unpublished]);
});

test("件数だけが変わっても条件を入れ替えず、新たな状態の分だけ間を開ける", () => {
  const next = { ...published, detail: "10" };
  const before = summaryParts([], [published, match]);
  const after = summaryParts([published, match], [next, failed, match]);

  expect(
    after.filter(({ entering }) => entering).map(({ item }) => item?.label),
  ).toEqual(["変換失敗", undefined]);
  expect(after[0]?.key).toBe(before[0]?.key);
  expect(after[0]?.item?.detail).toBe("10");
  expect(after.at(-1)?.key).toBe(before.at(-1)?.key);
});
