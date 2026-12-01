import { describe, expect, test } from "bun:test";

import { createMarkdown } from "../create-markdown";
import { imageDirective } from "../directives/image-directive";
import { toHtml } from "../html/to-html";

const markdown = createMarkdown({
  directives: [
    imageDirective({
      images: new Map([
        [
          "photo-01",
          {
            src: "/media/photo-01.avif",
            width: 1200,
            height: 800,
            alt: "海辺",
          },
        ],
      ]),
    }),
  ],
});

const htmlOf = (source: string): string =>
  toHtml(markdown.render(markdown.parse(source)).tree);

const codesOf = (source: string): string[] =>
  markdown.render(markdown.parse(source)).issues.map(({ code }) => code);

describe("記号を、HTML や記法として読まない書き方", () => {
  for (const { html, source } of [
    { source: "a < b のとき", html: "<p>a &#x3C; b のとき</p>" },
    { source: "1<2 かつ 3>2", html: "<p>1&#x3C;2 かつ 3>2</p>" },
    { source: "ありがとう <3", html: "<p>ありがとう &#x3C;3</p>" },
    { source: "{name} を置き換える", html: "<p>{name} を置き換える</p>" },
    {
      source: "Note:this は directive ではない。時刻は 12:30pm。",
      html: "<p>Note:this は directive ではない。時刻は 12:30pm。</p>",
    },
    {
      source: '本文に :abbr[HTML]{title="HyperText"} を置く。',
      html: '<p>本文に :abbr[HTML]{title="HyperText"} を置く。</p>',
    },
  ]) {
    test(`「${source}」を、書いた文字のまま出し、誤りにしないこと`, () => {
      expect(htmlOf(source)).toBe(html);
      expect(codesOf(source)).toEqual([]);
    });
  }
});

describe("よく使われる書き方", () => {
  test("山括弧で囲んだ URL を、リンクにすること", () => {
    expect(htmlOf("出典は <https://example.com> です")).toBe(
      '<p>出典は <a href="https://example.com">https://example.com</a> です</p>',
    );
  });

  test("4つの空白で字下げした行を、コードブロックにすること", () => {
    expect(htmlOf("段落\n\n    const a = 1;")).toBe(
      "<p>段落</p>\n<pre><code>const a = 1;\n</code></pre>",
    );
  });

  test("外の URL の画像を、そのまま img にすること", () => {
    expect(htmlOf("![海辺](https://example.com/sea.jpg)")).toBe(
      '<p><img src="https://example.com/sea.jpg" alt="海辺"></p>',
    );
  });

  test("ID を `id=` で書いた画像の directive も、描くこと", () => {
    expect(htmlOf('前の段落。\n\n::image{id="photo-01"}\n\n後の段落。')).toBe(
      '<p>前の段落。</p>\n<figure><img src="/media/photo-01.avif" width="1200" height="800" alt="海辺" loading="lazy" decoding="async"></figure>\n<p>後の段落。</p>',
    );
  });

  test("定義に無いブロックの directive を、書いた文字のまま出し、誤りにすること", () => {
    const source = '::youtube{id="abc"}\n\n本文';

    expect(htmlOf(source)).toBe('<p>::youtube{id="abc"}</p>\n<p>本文</p>');
    expect(codesOf(source)).toEqual(["unknown-directive"]);
  });
});

test("Markdown と HTML が混ざった原稿を、誤り無しで HTML にすること", () => {
  const source = [
    "# 夏の記録",
    "",
    "**港**に着いた。<br>風が強い。",
    "",
    "* 海辺",
    "* 港",
    "",
    "```ts",
    "const a: Array<string> = [];",
    "```",
    "",
    "> 引用の中の <kbd>Esc</kbd>",
    "",
    "<details>",
    "<summary>メモ</summary>",
    "",
    "あとで書く。",
    "",
    "</details>",
    "",
    "1<2 は真。",
  ].join("\n");

  expect(htmlOf(source)).toBe(
    [
      "<h1>夏の記録</h1>",
      "<p><strong>港</strong>に着いた。<br>風が強い。</p>",
      "<ul>",
      "<li>海辺</li>",
      "<li>港</li>",
      "</ul>",
      '<pre><code class="language-ts">const a: Array&#x3C;string> = [];',
      "</code></pre>",
      "<blockquote>",
      "<p>引用の中の <kbd>Esc</kbd></p>",
      "</blockquote>",
      "<details>",
      "<summary>メモ</summary>",
      "<p>あとで書く。</p>",
      "</details>",
      "<p>1&#x3C;2 は真。</p>",
    ].join("\n"),
  );
  expect(codesOf(source)).toEqual([]);
});
