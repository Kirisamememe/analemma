import { expect, test } from "bun:test";

import { extractPlainText } from "@/platform/markdown/extract-plain-text";

test("見出し・装飾・リンクの URL・画像・directive・コードの囲みを除いたプレーンテキストを返すこと", () => {
  const body = [
    "# 見出し",
    "",
    "**強調**と[案内](https://example.com)と`code()`",
    "",
    "::image{#019b0000-0000-7000-8000-000000000001}",
    "",
    "![外の画像](https://example.com/photo.jpg)",
  ].join("\n");

  expect(extractPlainText(body)).toBe("見出し 強調と案内とcode()");
});
