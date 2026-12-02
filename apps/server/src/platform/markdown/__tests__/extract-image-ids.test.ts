import { expect, test } from "bun:test";

import { extractImageIds } from "@/platform/markdown/extract-image-ids";

test("本文の画像 directive から ID を重複なく集め、外の URL や書き誤った directive を含めないこと", () => {
  const body = [
    "::image{#first}",
    "",
    "![外の画像](https://example.com/photo.jpg)",
    "",
    "::image[キャプション]{#second}",
    "",
    "::image{#first}",
    "",
    "::image{#bad .wide}",
    "",
    "::image",
  ].join("\n");

  expect(extractImageIds(body)).toEqual(["first", "second"]);
});
