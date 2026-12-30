import { describe, expect, test } from "bun:test";

import { joinSentences } from "@/i18n/join-sentences";

describe("訳した文をつなぐ", () => {
  test.each([
    [[], ""],
    [["長すぎます"], "長すぎます"],
    [
      ["長すぎます", "値の形式を確認してください"],
      "長すぎます。値の形式を確認してください。",
    ],
    [
      ["保存できませんでした。もう一度試してください。", "長すぎます"],
      "保存できませんでした。もう一度試してください。長すぎます。",
    ],
    [
      ["This is too long.", "Check the format."],
      "This is too long. Check the format.",
    ],
  ])("%j は %j になる", (sentences, joined) => {
    expect(joinSentences(sentences)).toBe(joined);
  });
});
