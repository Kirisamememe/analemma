import { describe, expect, test } from "bun:test";

import { changedErrorKeys, clearedErrorKeys } from "../server-errors";

describe("changedErrorKeys", () => {
  test("追加・変更・削除された場所だけを返す", () => {
    const previous = new Map([
      ["slug", "重複"],
      ["content.title", "必須"],
      ["content.body", "長すぎます"],
    ]);

    expect(
      changedErrorKeys(previous, {
        slug: "重複",
        "content.title": "形式が違います",
        "content.link": "URL",
      }).toSorted(),
    ).toEqual(["content.body", "content.link", "content.title"]);
  });
});

describe("clearedErrorKeys", () => {
  test("指定した場所と、その場所を含む親のまとまりだけを返す", () => {
    const errors = new Map([
      ["content.hero", "親の誤り"],
      ["content.hero/name", "欄の誤り"],
      ["content.hero/link", "別の欄の誤り"],
      ["content.heroine", "前方一致する別の欄"],
    ]);

    expect(clearedErrorKeys(errors, "content.hero/name").toSorted()).toEqual([
      "content.hero",
      "content.hero/name",
    ]);
  });
});
