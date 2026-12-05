import { describe, expect, test } from "bun:test";

import { escapedHeading, plainHeading } from "../heading-text";

describe("見出しの平文", () => {
  test.each([
    {
      name: "書式の記号を除く",
      source: "# **太字** と *斜体* と ~~線~~",
      expected: "太字 と 斜体 と 線",
    },
    {
      name: "インラインコードは中身を残す",
      source: "# `code` の話",
      expected: "code の話",
    },
    {
      name: "リンクは文字だけを残す",
      source: "# [Analemma](https://example.com) について",
      expected: "Analemma について",
    },
    {
      name: "画像は代わりの文字を残す",
      source: "# ![図](a.png) の説明",
      expected: "図 の説明",
    },
    { name: "HTML のタグを除く", source: "# a <b>b</b>", expected: "a b" },
    {
      name: "逃がした記号と文字参照を戻す",
      source: String.raw`# \*a\* &amp; b`,
      expected: "*a* & b",
    },
    { name: "閉じの # を除く", source: "# a ##", expected: "a" },
    { name: "Setext の見出し", source: "a\n===", expected: "a" },
  ])("$name", ({ source, expected }) => {
    expect(plainHeading(source)).toBe(expected);
  });
});

describe("平文を見出しに書く", () => {
  test.each([
    "a*b*",
    "_x_ と __y__",
    "`code`",
    "[link](https://example.com)",
    "![image](a.png)",
    "[^1]",
    "<b>bold</b>",
    "&amp; と &#38; と &",
    String.raw`C:\Users\a`,
    "ends with \\",
    String.raw`a\*`,
    "~~strike~~",
    "C#",
    "issue #",
    "issue ##",
    "#",
    "#tag",
    "1. 番号",
    "- 箇条書き",
    "> 引用",
    "| a | b |",
    "日本語の **強調**",
  ])("%p を書いて読むと、同じ平文に戻る", (plain) => {
    expect(plainHeading(`# ${escapedHeading(plain)}`)).toBe(plain);
  });

  test("記法に読まれない文字は、逃がさない", () => {
    expect(escapedHeading("Hello, world! 1 + 1 = 2 (a) {b} C# & more")).toBe(
      "Hello, world! 1 + 1 = 2 (a) {b} C# & more",
    );
  });
});
