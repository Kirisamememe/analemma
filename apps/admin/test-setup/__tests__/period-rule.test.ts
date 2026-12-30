import { expect, test } from "bun:test";

import { followsPeriodRule } from "../period-rule";

test("1文だけの文言は、句点を付けないときだけ決まりに合う", () => {
  expect(followsPeriodRule("保存しました")).toBe(true);
  expect(followsPeriodRule("削除しますか？")).toBe(true);
  expect(followsPeriodRule("保存しました。")).toBe(false);
});

test("2文以上の文言は、最後の文も閉じたときだけ決まりに合う", () => {
  expect(followsPeriodRule("保存できません。やり直してください。")).toBe(true);
  expect(followsPeriodRule("元に戻せません。削除しますか？")).toBe(true);
  expect(followsPeriodRule("保存できません。やり直してください")).toBe(false);
  expect(followsPeriodRule("削除しますか？元に戻せません")).toBe(false);
});
