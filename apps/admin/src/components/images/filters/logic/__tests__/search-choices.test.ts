import { expect, test } from "bun:test";

import { searchChoices } from "@/components/images/filters/logic/search-choices";

const choices = ["山", "海岸", "海"].map((name) => ({ name }));

test("検索欄を出している間は、前後の空白を除いた文字列に名前が合う候補だけを残す", () => {
  expect(searchChoices(choices, { query: " 海 ", searchable: true })).toEqual([
    { name: "海岸" },
    { name: "海" },
  ]);
  expect(searchChoices(choices, { query: "", searchable: true })).toEqual(
    choices,
  );
  expect(searchChoices(choices, { query: "空", searchable: true })).toEqual([]);
});

test("検索欄を出していない間は、残っている検索の文字列でも絞らない", () => {
  expect(searchChoices(choices, { query: "空", searchable: false })).toEqual(
    choices,
  );
});
