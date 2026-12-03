import { describe, expect, test } from "bun:test";

import { extractPlainText } from "@/platform/markdown/extract-plain-text";

describe("extractPlainText", () => {
  test("空文字列や空白だけ、画像・directive だけの本文では空文字列を返すこと", () => {
    expect(extractPlainText("")).toBe("");
    expect(extractPlainText("   \n\t\n  ")).toBe("");
    expect(
      extractPlainText("::image{#019b0000-0000-7000-8000-000000000001}"),
    ).toBe("");
    expect(
      extractPlainText("![外の画像](https://example.com/photo.jpg)\n\n---"),
    ).toBe("");
  });

  test("見出し・強調・リンクの URL・画像・directive・コードの囲みを除き地の文にすること", () => {
    const body = [
      "# 春の記録",
      "",
      "最初の**大事な***話*と~~古い~~語、[案内](https://example.com/guide)や[参照][ref]を読む。",
      "",
      "![風景](https://example.com/view.jpg)",
      "",
      "![参照画像][pic]",
      "",
      "::image[夕焼けの海]{#019b0000-0000-7000-8000-000000000001}",
      "",
      "`inline()` とコードブロック:",
      "",
      "```ts",
      "const value = 42;",
      "```",
      "",
      "[ref]: https://example.com/ref",
      "[pic]: https://example.com/pic.jpg",
    ].join("\n");

    expect(extractPlainText(body)).toBe(
      "春の記録 最初の大事な話と古い語、案内や参照を読む。 inline() とコードブロック: const value = 42;",
    );
  });

  test("引用・箇条書き・表・HTML・脚注を扱い、連続空白と全角空白をつめること", () => {
    const body = [
      "> 引用の\t\t文",
      "",
      "- りんご",
      "- みかん　　夏みかん",
      "",
      "| 列A | 列B |",
      "| --- | --- |",
      "| 1 | 2 |",
      "",
      "<div>ブロックHTML</div>",
      "",
      "<span>インラインHTML</span> 本文[^1]",
      "",
      "[^1]: 脚注の本文",
    ].join("\n");

    expect(extractPlainText(body)).toBe(
      "引用の 文 りんご みかん 夏みかん 列A 列B 1 2 インラインHTML 本文",
    );
  });
});
