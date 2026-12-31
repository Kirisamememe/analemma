import { describe, expect, test } from "bun:test";

import { ARTICLE_OPENING_MAX_LENGTH } from "@analemma/contract";

import { toArticleOpening } from "@/features/articles/reading/to-article-opening";

describe("toArticleOpening", () => {
  test("空文字列や空白だけ、画像・directive だけの本文では空文字列を返すこと", () => {
    expect(toArticleOpening("")).toBe("");
    expect(toArticleOpening("   \n\t\n  ")).toBe("");
    expect(
      toArticleOpening("::image{#019b0000-0000-7000-8000-000000000001}"),
    ).toBe("");
    expect(
      toArticleOpening("![外の画像](https://example.com/photo.jpg)\n\n---"),
    ).toBe("");
  });

  test("見出し・強調・コードブロックの記号と、リンクの URL・画像・directive を除いて、プレーンテキストにすること", () => {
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

    expect(toArticleOpening(body)).toBe(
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

    expect(toArticleOpening(body)).toBe(
      "引用の 文 りんご みかん 夏みかん 列A 列B 1 2 インラインHTML 本文",
    );
  });

  test("先頭160文字で切り詰め、境界のサロゲートペアを壊さないこと", () => {
    const long = "あ".repeat(ARTICLE_OPENING_MAX_LENGTH + 20);
    expect(toArticleOpening(long)).toBe(
      "あ".repeat(ARTICLE_OPENING_MAX_LENGTH),
    );

    const boundary = `${"あ".repeat(ARTICLE_OPENING_MAX_LENGTH - 1)}🌅後ろ`;
    const opening = toArticleOpening(boundary);
    expect(opening).toBe("あ".repeat(ARTICLE_OPENING_MAX_LENGTH - 1));
    expect(opening.isWellFormed()).toBe(true);
    expect(opening.length).toBeLessThanOrEqual(ARTICLE_OPENING_MAX_LENGTH);
  });
});
