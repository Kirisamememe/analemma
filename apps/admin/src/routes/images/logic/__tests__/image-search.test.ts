import { expect, test } from "bun:test";

import { imageSearch } from "../image-search";

const coast = "019b0000-0000-7000-8000-00000000000a";
const winter = "019b0000-0000-7000-8000-00000000000b";

test("選択順や ID の大文字と小文字が違っても同じ絞り込み条件になる", () => {
  expect(
    imageSearch({
      tags: [winter, coast.toUpperCase(), coast],
      match: "all",
      order: "title",
    }),
  ).toEqual({
    tags: [coast, winter],
    match: "all",
    order: "title",
  });
});

test("タグを選び直す間は一致条件を保ち、タグ無しでは解除する", () => {
  expect(imageSearch({ tags: "untagged", match: "all" })).toEqual({
    tags: "untagged",
  });
  expect(imageSearch({ tags: coast, match: "all" })).toEqual({
    tags: [coast],
    match: "all",
  });
  expect(imageSearch({ tags: [], match: "all" })).toEqual({ match: "all" });
});

test("無効なタグと並び順は既定の一覧に戻す", () => {
  expect(imageSearch({ tags: [false, null, "x"], order: "random" })).toEqual(
    {},
  );
});
