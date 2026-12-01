import { describe, expect, test } from "bun:test";

import { createMarkdown } from "../../create-markdown";
import type { MarkdownIssue } from "../../markdown-issue";
import {
  DISALLOWED_HTML_ATTRIBUTE,
  DISALLOWED_HTML_ELEMENT,
} from "../disallowed-html";
import { toHtml } from "../to-html";

const markdown = createMarkdown();

const htmlOf = (source: string): string =>
  toHtml(markdown.render(markdown.parse(source)).tree);

const issuesOf = (source: string): readonly MarkdownIssue[] =>
  markdown.render(markdown.parse(source)).issues;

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
          end: source.lastIndexOf(">") + 1,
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
  for (const { html, source, values } of [
    {
      source: '<div onclick="x()">a</div>',
      html: "<div>a</div>",
      values: { element: "div", attribute: "onclick" },
    },
    {
      source: '<span style="color:red">a</span>',
      html: "<p><span>a</span></p>",
      values: { element: "span", attribute: "style" },
    },
    {
      source: '<span class="c">a</span>',
      html: "<p><span>a</span></p>",
      values: { element: "span", attribute: "class" },
    },
    {
      source: '<code class="language-ts x">a</code>',
      html: '<p><code class="language-ts">a</code></p>',
      values: { element: "code", attribute: "class" },
    },
    {
      source: "[x](javascript:alert(1))",
      html: "<p><a>x</a></p>",
      values: { element: "a", attribute: "href" },
    },
    {
      source: '<img src="https://example.com/a.png" srcset="a 1x">',
      html: '<img src="https://example.com/a.png">',
      values: { element: "img", attribute: "srcset" },
    },
  ]) {
    test(`「${source}」の属性か、属性の値を消し、誤りにすること`, () => {
      expect(htmlOf(source)).toBe(html);
      expect(issuesOf(source)).toEqual([
        {
          code: DISALLOWED_HTML_ATTRIBUTE,
          start: 0,
          end: source.length,
          values,
        },
      ]);
    });
  }

  test("id の前に、決まった文字列を付け、誤りにしないこと", () => {
    const source = '<h2 id="top">見出し</h2>';

    expect(htmlOf(source)).toBe('<h2 id="user-content-top">見出し</h2>');
    expect(issuesOf(source)).toEqual([]);
  });
});

describe("誤りの位置", () => {
  test("本文の文字列の中の、要素の始まりから終わりまでを指すこと", () => {
    const source =
      '前の段落\n\n中 <span class="c">s</span> と <blink>b</blink>';

    const slices = issuesOf(source).map(({ end, start }) =>
      source.slice(start, end),
    );

    expect(slices).toEqual(['<span class="c">s</span>', "<blink>b</blink>"]);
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
      const slices = issuesOf(source).map(({ end, start }) =>
        source.slice(start, end),
      );

      expect(slices).toEqual(['<span class="box">内容</span>']);
    });
  }

  test("タブで字下げした HTML の後ろの要素の位置を、ずらさないこと", () => {
    const source =
      '- 一つ目\n\n  <div>\n\t<p>説明1</p>\n\t<p>説明2</p>\n\t<p>説明3</p>\n\t</div>\n\n<span class="box">内容</span>';

    const slices = issuesOf(source).map(({ end, start }) =>
      source.slice(start, end),
    );

    expect(slices).toEqual(['<span class="box">内容</span>']);
  });

  test("引用の中で、2行目に書いた属性の誤りも、要素の位置を指すこと", () => {
    const source = '> <span\n> class="x">本文</span> と文';

    const slices = issuesOf(source).map(({ end, start }) =>
      source.slice(start, end),
    );

    expect(slices).toEqual(['<span\n> class="x">本文</span>']);
  });

  test("引用の中で、行をまたいで閉じる要素の終わりも、ずれないこと", () => {
    const source = "> <blink>\n> 点滅\n> </blink>\n\n後";

    const slices = issuesOf(source).map(({ end, start }) =>
      source.slice(start, end),
    );

    expect(slices).toEqual(["<blink>\n> 点滅\n> </blink>"]);
  });

  test("先頭に BOM があっても、要素の位置がずれないこと", () => {
    const source = '\uFEFF<blink>a</blink>\n\n中 <span class="c">s</span>';

    const slices = issuesOf(source).map(({ end, start }) =>
      source.slice(start, end),
    );

    expect(slices).toEqual(["<blink>a</blink>", '<span class="c">s</span>']);
  });
});
