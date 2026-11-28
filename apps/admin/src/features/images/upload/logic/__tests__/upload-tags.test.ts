import { expect, test } from "bun:test";

import { uploadTagChanges } from "../upload-tags";

test("並び順の違いは保存せず、応答が届かなかったタグは選択を取り消しても照合する", () => {
  const one = { id: "1", name: "森" };
  const two = { id: "2", name: "風景" };
  expect([
    ...uploadTagChanges({
      saved: [one, two],
      selected: [two, one],
      retry: ["3"],
    }),
  ]).toEqual([["3", false]]);
  expect([
    ...uploadTagChanges({ saved: [one], selected: [two], retry: [] }),
  ]).toEqual([
    ["2", true],
    ["1", false],
  ]);
});
