import { describe, expect, test } from "bun:test";

import type { MarkdownIssue } from "@analemma/markdown-parser";

import { createMarkdown } from "../../create-markdown";
import {
  DISALLOWED_HTML_ATTRIBUTE,
  DISALLOWED_HTML_ELEMENT,
} from "../../html-issue";
import { toHtml } from "../../to-html";

const markdown = createMarkdown();

const htmlOf = (source: string): string =>
  toHtml(markdown.render(markdown.parse(source)).tree);

const issuesOf = (source: string): readonly MarkdownIssue[] =>
  markdown.render(markdown.parse(source)).issues;

const slicesOf = (source: string): string[] =>
  issuesOf(source).map(({ end, start }) => source.slice(start, end));

describe("許可した HTML", () => {
  for (const { html, source } of [
    { source: "1行目<br>2行目", html: "<p>1行目<br>2行目</p>" },
    {
      source: "<kbd>Ctrl</kbd> + <kbd>C</kbd>",
      html: "<p><kbd>Ctrl</kbd> + <kbd>C</kbd></p>",
    },
    {
      source: "<ruby>漢字<rt>かんじ</rt></ruby>",
      html: "<p><ruby>漢字<rt>かんじ</rt></ruby></p>",
    },
    {
      source: "<details><summary>詳細</summary>\n\n本文\n\n</details>",
      html: "<details><summary>詳細</summary>\n<p>本文</p>\n</details>",
    },
    {
      source: "<div align=center>中央</div>",
      html: '<div align="center">中央</div>',
    },
    {
      source: '<img src="https://example.com/a.png" width="300" alt="海">',
      html: '<img src="https://example.com/a.png" width="300" alt="海">',
    },
  ]) {
    test(`「${source}」を通し、誤りにしないこと`, () => {
      expect(htmlOf(source)).toBe(html);
      expect(issuesOf(source)).toEqual([]);
    });
  }
});

describe("複数の行にわたる HTML", () => {
  test("pre の中の、行の間の改行と字下げを、変えないこと", () => {
    expect(htmlOf("<pre>\n  1行目\n    2行目\n</pre>")).toBe(
      "<pre>  1行目\n    2行目\n</pre>",
    );
  });

  test("引用の中でも、引用の記号だけを除き、pre の中の行の間の改行と字下げを残すこと", () => {
    expect(htmlOf("> <pre>\n>   1行目\n>     2行目\n> </pre>")).toBe(
      "<blockquote>\n<pre>  1行目\n    2行目\n</pre>\n</blockquote>",
    );
  });

  test("行をまたぐ開始タグを、1つの要素として読むこと", () => {
    const source = '> <span\n> title="補足">本文</span>';

    expect(htmlOf(source)).toBe(
      '<blockquote>\n<p><span title="補足">本文</span></p>\n</blockquote>',
    );
    expect(issuesOf(source)).toEqual([]);
  });
});

describe("許可していない要素", () => {
  for (const { element, html, source } of [
    {
      source: "前<script>alert(1)</script>後",
      html: "<p>前後</p>",
      element: "script",
    },
    { source: "<style>p{color:red}</style>", html: "", element: "style" },
    {
      source: '<iframe src="https://example.com"></iframe>',
      html: "",
      element: "iframe",
    },
    { source: "<form>送信</form>", html: "送信", element: "form" },
    { source: "<blink>点滅</blink>", html: "<p>点滅</p>", element: "blink" },
  ]) {
    test(`「${source}」の要素を消し、誤りにすること`, () => {
      expect(htmlOf(source)).toBe(html);
      expect(issuesOf(source)).toEqual([
        {
          code: DISALLOWED_HTML_ELEMENT,
          start: source.indexOf("<"),
          end: source.indexOf(">") + 1,
          values: { element },
        },
      ]);
    });
  }

  test("型の山括弧を要素として読んだときも、誤りにすること", () => {
    const source = "Vec<String> を返す関数";

    expect(htmlOf(source)).toBe("<p>Vec を返す関数</p>");
    expect(issuesOf(source).map(({ values }) => values)).toEqual([
      { element: "string" },
    ]);
  });

  test("HTML のコメントを消し、誤りにしないこと", () => {
    const source = "前\n\n<!-- more -->\n\n後";

    expect(htmlOf(source)).toBe("<p>前</p>\n\n<p>後</p>");
    expect(issuesOf(source)).toEqual([]);
  });
});

describe("許可していない属性", () => {
  for (const { at, html, source, values } of [
    {
      source: '<div onclick="x()">a</div>',
      html: "<div>a</div>",
      at: '<div onclick="x()">',
      values: { element: "div", attribute: "onclick" },
    },
    {
      source: '<span style="color:red">a</span>',
      html: "<p><span>a</span></p>",
      at: '<span style="color:red">',
      values: { element: "span", attribute: "style" },
    },
    {
      source: '<span class="c">a</span>',
      html: "<p><span>a</span></p>",
      at: '<span class="c">',
      values: { element: "span", attribute: "class" },
    },
    {
      source: '<code class="language-ts x">a</code>',
      html: '<p><code class="language-ts">a</code></p>',
      at: '<code class="language-ts x">',
      values: { element: "code", attribute: "class" },
    },
    {
      source: "[x](javascript:alert(1))",
      html: "<p><a>x</a></p>",
      at: "[x](javascript:alert(1))",
      values: { element: "a", attribute: "href" },
    },
    {
      source: '<img src="https://example.com/a.png" srcset="a 1x">',
      html: '<img src="https://example.com/a.png">',
      at: '<img src="https://example.com/a.png" srcset="a 1x">',
      values: { element: "img", attribute: "srcset" },
    },
  ]) {
    test(`「${source}」の属性か、属性の値を消し、誤りにすること`, () => {
      expect(htmlOf(source)).toBe(html);
      expect(issuesOf(source)).toEqual([
        { code: DISALLOWED_HTML_ATTRIBUTE, start: 0, end: at.length, values },
      ]);
    });
  }

  test("id の前に、決まった文字列を付け、誤りにしないこと", () => {
    const source = '<h2 id="top">見出し</h2>';

    expect(htmlOf(source)).toBe('<h2 id="user-content-top">見出し</h2>');
    expect(issuesOf(source)).toEqual([]);
  });
});

describe("本文に書いていない要素が、本文の HTML を閉じるとき", () => {
  for (const element of [
    "title",
    "textarea",
    "script",
    "iframe",
    "style",
    "xmp",
  ]) {
    test(`セルの足りない行に、閉じていない <${element}> を書いても、後ろの本文を残し、開始タグを指すこと`, () => {
      const source = `| 名前 | 意味 |\n| --- | --- |\n| <${element}> |\n\n後の段落`;
      const start = source.indexOf("<");

      expect(htmlOf(source)).toEndWith("</table>\n<p>後の段落</p>");
      expect(issuesOf(source)).toEqual([
        {
          code: DISALLOWED_HTML_ELEMENT,
          start,
          end: start + `<${element}>`.length,
          values: { element },
        },
      ]);
    });
  }

  for (const { place, rest, slices, source } of [
    {
      place: "セルのそろった行の、閉じていない要素",
      source: "| 名前 | 意味 |\n| --- | --- |\n| <title> | 残る文字 |",
      rest: "<td>残る文字</td>",
      slices: ["<title>"],
    },
    {
      place: "セルの足りない行の、閉じた要素",
      source: "| 名前 | 意味 |\n| --- | --- |\n| <title>残る文字</title> |",
      rest: "<td>残る文字</td>",
      slices: ["<title>"],
    },
    {
      place: "セルの足りない行の、コードとして書いたタグ",
      source: "| 名前 | 意味 |\n| --- | --- |\n| `<title>` |",
      rest: "<td><code>&#x3C;title></code></td>",
      slices: [],
    },
    {
      place: "セルの足りない行の、表の外にしか書けない要素",
      source: "| 名前 | 意味 |\n| --- | --- |\n| <caption> |\n\n後の段落",
      rest: "<p>後の段落</p>",
      slices: ["<caption>"],
    },
    {
      place: "脚注の、閉じていない許可した要素",
      source: "本文[^a]\n\n[^a]: <s>残る文字",
      rest: "<s>残る文字 ",
      slices: [],
    },
    {
      place: "脚注の、閉じていない要素の属性",
      source: "本文[^a]\n\n[^a]: <s onclick=x>残る文字",
      rest: "<s>残る文字 ",
      slices: ["<s onclick=x>"],
    },
    {
      place: "脚注の、閉じていない許可していない要素",
      source: "残る文字[^a]\n\n[^a]: <title>",
      rest: "<p>残る文字<sup>",
      slices: ["<title>"],
    },
    {
      place: "脚注の、開始タグの無い終了タグ",
      source: "残る文字[^a]\n\n[^a]: </ol>",
      rest: "<p>残る文字<sup>",
      slices: [],
    },
    {
      place: "タスクリストの、閉じていない要素",
      source: "- [ ] <select>\n- [ ] 残る文字",
      rest: "残る文字",
      slices: ["<select>"],
    },
  ]) {
    test(`${place}でも、残りの本文を描き、消したものの開始タグだけを指すこと`, () => {
      expect(htmlOf(source)).toContain(rest);
      expect(slicesOf(source)).toEqual(slices);
    });
  }
});

describe("誤りの位置", () => {
  test("引用のタブの一部が HTML の字下げになっても、開始タグの範囲を指すこと", () => {
    const source = '🙂\n\n>\t<div class="x">本文</div>後';

    expect(slicesOf(source)).toEqual(['<div class="x">']);
  });

  test("本文に書いた HTML の要素の誤りは、開始タグを指すこと", () => {
    const source =
      '前の段落\n\n中 <span class="c">s</span> と <blink>b</blink>';

    expect(slicesOf(source)).toEqual(['<span class="c">', "<blink>"]);
  });

  test("Markdown の記法から作った要素の誤りは、その記法の始まりから終わりまでを指すこと", () => {
    expect(slicesOf("> 前 [x](javascript:alert(1)) 後")).toEqual([
      "[x](javascript:alert(1))",
    ]);
  });

  for (const source of [
    '> <div class="x">閉じない',
    '- 項目\n\n  <div class="x">閉じない',
    '本文[^a]\n\n[^a]: <div class="x">閉じない\n\n[^b]: 次の脚注',
    '<div class="x">閉じない\n\n次の段落',
  ]) {
    test(`閉じていない要素「${source}」でも、開始タグだけを指すこと`, () => {
      expect(slicesOf(source)).toEqual(['<div class="x">']);
    });
  }

  test("脚注を、定義とは逆の順に引いても、開始タグを指すこと", () => {
    const source =
      '本文[^b]と[^a]\n\n[^a]: <span>注釈A</span>\n\n[^b]: <div class="x">注釈B';

    expect(slicesOf(source)).toEqual(['<div class="x">']);
  });

  test("大文字で書いた要素の名前でも、開始タグを指すこと", () => {
    expect(slicesOf('前 <SPAN CLASS="c">s</SPAN> 後')).toEqual([
      '<SPAN CLASS="c">',
    ]);
  });

  test("引用符の中の `>` で、開始タグを終わらせないこと", () => {
    const source = '<a href="/a" title="x > y" onclick="z()">リンク</a>';

    expect(slicesOf(source)).toEqual([
      '<a href="/a" title="x > y" onclick="z()">',
    ]);
  });

  test("引用符で囲んでいない値の中の引用符を、値の始まりとして読まないこと", () => {
    const source = "<div title=it's class=c>文字 'x'></div>";

    expect(slicesOf(source)).toEqual(["<div title=it's class=c>"]);
  });

  for (const { place, source } of [
    {
      place: "引用",
      source: '> <div>\n> <span class="box">内容</span>\n> </div>',
    },
    {
      place: "箇条書き",
      source: '- 一つ目\n\n  <div>\n  <span class="box">内容</span>\n  </div>',
    },
    {
      place: "タブで字下げした箇条書き",
      source: '- 一つ目\n\n  <div>\n\t<span class="box">内容</span>\n  </div>',
    },
    {
      place: "脚注の定義",
      source:
        '本文[^1]\n\n[^1]: 脚注\n\n    <div>\n    <span class="box">内容</span>\n    </div>',
    },
    {
      place: "引用の中の箇条書き",
      source:
        '> - 一つ目\n>\n>   <div>\n>   <span class="box">内容</span>\n>   </div>',
    },
    {
      place: "改行が CRLF の本文",
      source: '> <div>\r\n> <span class="box">内容</span>\r\n> </div>',
    },
  ]) {
    test(`${place}の中の、複数の行にわたる HTML でも、要素の位置がずれないこと`, () => {
      expect(slicesOf(source)).toEqual(['<span class="box">']);
    });
  }

  test("タブで字下げした HTML の後ろの要素の位置を、ずらさないこと", () => {
    const source =
      '- 一つ目\n\n  <div>\n\t<p>説明1</p>\n\t<p>説明2</p>\n\t<p>説明3</p>\n\t</div>\n\n<span class="box">内容</span>';

    expect(slicesOf(source)).toEqual(['<span class="box">']);
  });

  test("引用の中で、行をまたぐ開始タグは、タグの終わりまでを指すこと", () => {
    const source = '> <span\n> class="x">本文</span> と文';

    expect(slicesOf(source)).toEqual(['<span\n> class="x">']);
  });

  test("引用の中で、行をまたいで閉じる要素も、開始タグだけを指すこと", () => {
    const source = "> <blink>\n> 点滅\n> </blink>\n\n後";

    expect(slicesOf(source)).toEqual(["<blink>"]);
  });

  test("先頭に BOM があっても、要素の位置がずれないこと", () => {
    const source = '\uFEFF<blink>a</blink>\n\n中 <span class="c">s</span>';

    expect(slicesOf(source)).toEqual(["<blink>", '<span class="c">']);
  });
});
