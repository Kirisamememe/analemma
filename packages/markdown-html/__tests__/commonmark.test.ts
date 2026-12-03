import { expect, test } from "bun:test";
import { tests } from "commonmark-spec";
import { raw } from "hast-util-raw";
import { toHtml as serialize } from "hast-util-to-html";

import { createMarkdown, toHtml } from "../src/index";

const expectations = {
  "4空白の字下げでコードブロックを作らない": {
    "1": "<p>foo\tbaz\t\tbim</p>",
    "2": "<p>foo\tbaz\t\tbim</p>",
    "3": "<p>a\ta\nὐ\ta</p>",
    "5": "<ul>\n<li>\n<p>foo</p>\n<p>bar</p>\n</li>\n</ul>",
    "6": "<blockquote>\n<p>foo</p>\n</blockquote>",
    "7": "<ul>\n<li>foo</li>\n</ul>",
    "8": "<p>foo\nbar</p>",
    "18": "<p>[]</p>",
    "36": "<p>föfö</p>",
    "48": "<hr>",
    "69": "<h1>foo</h1>",
    "85": "<p>Foo\n---</p>\n<h2>Foo</h2>",
    "100": "<h2>foo</h2>",
    "107": "<p>a simple\nindented code block</p>",
    "110": "<p><a>\n<em>hi</em></a></p><a>\n<ul>\n<li>one</li>\n</ul></a>",
    "111": "<p>chunk1</p>\n<p>chunk2</p>\n<p>chunk3</p>",
    "112": "<p>chunk1</p>\n<p>chunk2</p>",
    "114": "<p>foo\nbar</p>",
    "115": "<h1>Heading</h1>\n<h2>foo\nHeading</h2>\n<h2>foo</h2>",
    "116": "<p>foo\nbar</p>",
    "117": "<p>foo</p>",
    "118": "<p>foo</p>",
    "134": "<p><code>    aaa    </code></p>",
    "184": "  <div>\n    <div></div></div>",
    "191":
      "<table>\n  <tbody><tr>\n    <td>\n      Hi\n    </td>\n  </tr>\n</tbody></table>",
    "211": '<p><a href="/url" title="title">foo</a></p>',
    "225": "<p>aaa\nbbb</p>",
    "231": "<blockquote>\n<h1>Foo</h1>\n<p>bar\nbaz</p>\n</blockquote>",
    "236": "<blockquote>\n<p>foo\nbar</p>\n</blockquote>",
    "252":
      "<blockquote>\n<p>code</p>\n</blockquote>\n<blockquote>\n<p>not code</p>\n</blockquote>",
    "253":
      "<p>A paragraph\nwith two lines.</p>\n<p>indented code</p>\n<blockquote>\n<p>A block quote.</p>\n</blockquote>",
    "254":
      "<ol>\n<li>\n<p>A paragraph\nwith two lines.</p>\n<p>indented code</p>\n<blockquote>\n<p>A block quote.</p>\n</blockquote>\n</li>\n</ol>",
    "257": "<ul>\n<li>one</li>\n</ul>\n<p>two</p>",
    "264": "<ul>\n<li>\n<p>Foo</p>\n<p>bar</p>\n<p>baz</p>\n</li>\n</ul>",
    "270": "<ul>\n<li>\n<p>foo</p>\n<p>bar</p>\n</li>\n</ul>",
    "271": '<ol start="10">\n<li>\n<p>foo</p>\n<p>bar</p>\n</li>\n</ol>',
    "272": "<p>indented code</p>\n<p>paragraph</p>\n<p>more code</p>",
    "273":
      "<ol>\n<li>\n<p>indented code</p>\n<p>paragraph</p>\n<p>more code</p>\n</li>\n</ol>",
    "274":
      "<ol>\n<li>\n<p>indented code</p>\n<p>paragraph</p>\n<p>more code</p>\n</li>\n</ol>",
    "278":
      "<ul>\n<li>foo</li>\n<li>\n<pre><code>bar\n</code></pre>\n</li>\n<li>baz</li>\n</ul>",
    "286":
      "<ol>\n<li>\n<p>A paragraph\nwith two lines.</p>\n<p>indented code</p>\n<blockquote>\n<p>A block quote.</p>\n</blockquote>\n</li>\n</ol>",
    "287":
      "<ol>\n<li>\n<p>A paragraph\nwith two lines.</p>\n<p>indented code</p>\n<blockquote>\n<p>A block quote.</p>\n</blockquote>\n</li>\n</ol>",
    "288":
      "<ol>\n<li>\n<p>A paragraph\nwith two lines.</p>\n<p>indented code</p>\n<blockquote>\n<p>A block quote.</p>\n</blockquote>\n</li>\n</ol>",
    "289":
      "<ol>\n<li>\n<p>A paragraph\nwith two lines.</p>\n<p>indented code</p>\n<blockquote>\n<p>A block quote.</p>\n</blockquote>\n</li>\n</ol>",
    "290":
      "<ol>\n<li>\n<p>A paragraph\nwith two lines.</p>\n<p>indented code</p>\n<blockquote>\n<p>A block quote.</p>\n</blockquote>\n</li>\n</ol>",
    "313":
      '<ol>\n<li>\n<p>a</p>\n</li>\n<li>\n<p>b</p>\n</li>\n</ol>\n<ol start="3">\n<li>c</li>\n</ol>',
  },
  "コードブロックの pre に、言語の名前を data-language でも付ける": {
    "24": '<pre data-language="foo+bar"><code class="language-foo+bar">foo\n</code></pre>',
    "34": '<pre data-language="föö"><code class="language-föö">foo\n</code></pre>',
    "142":
      '<pre data-language="ruby"><code class="language-ruby">def foo(x)\n  return 3\nend\n</code></pre>',
    "143":
      '<pre data-language="ruby"><code class="language-ruby">def foo(x)\n  return 3\nend\n</code></pre>',
    "144": '<pre data-language=";"><code class="language-;"></code></pre>',
    "146":
      '<pre data-language="aa"><code class="language-aa">foo\n</code></pre>',
  },
  "4空白の字下げでコードブロックを作らず、HTML のコメントを取り除く": {
    "183": "  \n    ",
    "309":
      "<ul>\n<li>\n<p>foo</p>\n<p>notcode</p>\n</li>\n<li>\n<p>foo</p>\n</li>\n</ul>\n\n<p>code</p>",
  },
  "許可の一覧にない HTML 要素を取り除き、中の本文を残す": {
    "150": " <div>\n  *hello*\n         <a></a></div>",
    "163": "\n*bar*\n",
    "171": "\n*foo*\n\n_bar_\n\n",
    "201": "<p>[foo]: (baz)</p>\n<p>[foo]</p>",
    "491": "<p>[link]()</p>",
    "524": "<p>[foo </p>",
    "536": "<p>[foo </p>",
    "613": "<p><a></a></p>",
    "614": "<p><a></a></p>",
    "615": "<p><a></a></p>",
    "617": "<p>Foo </p>",
  },
  "許可の一覧にない HTML 属性を取り除く": {
    "152": "<div>\n<p><em>Markdown</em></p>\n</div>",
    "164": "<i>\n*bar*\n</i>",
    "169":
      "<pre><code>\nimport Text.HTML.TagSoup\n\nmain :: IO ()\nmain = print $ parseTags tags\n</code></pre>\n<p>okay</p>",
    "616": "<p><a></a></p>",
  },
  "id に user-content- を付け、許可の一覧にない class を取り除く": {
    "153": '<div id="user-content-foo">\n</div>',
    "154": '<div id="user-content-foo">\n</div>',
  },
  "script と style は中身も取り除く": {
    "170": "\n<p>okay</p>",
    "172": "\n<p>okay</p>",
    "173": "",
    "176": "\n<p><em>foo</em></p>",
    "178": "1. *bar*",
  },
  "HTML のコメントを取り除く。HTML 断片でコメントとして読まれる宣言や処理命令も同じ扱いにする":
    {
      "177": "*bar*\n<p><em>baz</em></p>",
      "179": "\n<p>okay</p>",
      "180": "';\n\n?>\n<p>okay</p>",
      "182": "\n<p>okay</p>",
      "308":
        "<ul>\n<li>foo</li>\n<li>bar</li>\n</ul>\n\n<ul>\n<li>baz</li>\n<li>bim</li>\n</ul>",
      "625": "<p>foo </p>",
      "626": "<p>foo  foo --></p>\n<p>foo  foo --></p>",
      "627": "<p>foo </p>",
      "628": "<p>foo </p>",
      "629": "<p>foo &#x26;&#x3C;]]></p>",
    },
  "相対 URL の最初の部分にあるコロンも許可の一覧で protocol の区切りとして扱う":
    {
      "500": "<p><a>link</a></p>",
    },
  "許可の一覧にない URL の protocol を持つ href を取り除く": {
    "598": "<p><a>a+b+c:d</a></p>",
    "599": "<p><a>made-up-scheme://foo,bar</a></p>",
    "601": "<p><a>localhost:5001/foo</a></p>",
  },
  "許可の一覧の小文字の mailto と一致しない href を取り除く": {
    "597": "<p><a>MAILTO:FOO@BAR.BAZ</a></p>",
  },
  "GFM の自動リンクで、山括弧に囲まれていない URL やメールアドレスもリンクにする":
    {
      "602":
        '<p>&#x3C;<a href="https://foo.bar/baz">https://foo.bar/baz</a> bim></p>',
      "608": '<p>&#x3C; <a href="https://foo.bar">https://foo.bar</a> ></p>',
      "611": '<p><a href="https://example.com">https://example.com</a></p>',
      "612":
        '<p><a href="mailto:foo@bar.example.com">foo@bar.example.com</a></p>',
    },
};

const examples = tests.map(({ number, section, markdown, html }) => ({
  number,
  section,
  markdown: markdown.replaceAll("→", "\t"),
  html: html.replaceAll("→", "\t"),
}));

const differences = Object.entries(expectations).flatMap(([reason, cases]) =>
  Object.entries(cases).map(([id, html]) => ({
    number: Number(id),
    reason,
    html,
  })),
);

const byNumber = new Map(differences.map((entry) => [entry.number, entry]));
const markdown = createMarkdown();

const officialHtml = (html: string): string =>
  serialize(
    raw({
      type: "root",
      children: [{ type: "raw", value: html.replace(/\n$/v, "") }],
    }),
  );

test("配布された652例の番号・節・原稿・HTML が CommonMark 0.31.2 の公式 JSON と一致すること", async () => {
  const source = examples.map(({ number, section, markdown: input, html }) => [
    number,
    section,
    input,
    html,
  ]);

  expect(examples).toHaveLength(652);
  const encoded = new TextEncoder().encode(JSON.stringify(source));
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  expect(new Uint8Array(digest).toHex()).toBe(
    "a907304c4febb5b10d11490cda517f771a3e8aee2a48e208166fbda0ee4c4b37",
  );
});

test("公開用の HTML が仕様と異なる例には、公式の例ごとに期待値が1つあること", () => {
  expect(byNumber.size).toBe(differences.length);

  for (const entry of differences) {
    const example = examples.find(({ number }) => number === entry.number);
    expect(example).toBeDefined();
    expect(entry.html).not.toBe(officialHtml(example?.html ?? ""));
  }
});

for (const example of examples) {
  const difference = byNumber.get(example.number);
  const rule = difference?.reason ?? "仕様と同じ HTML になる";

  test(`CommonMark 0.31.2 §${example.section} #${String(example.number)} が公開用の期待値に合うこと（${rule}）`, () => {
    const rendered = markdown.render(markdown.parse(example.markdown));
    expect(toHtml(rendered.tree)).toBe(
      difference?.html ?? officialHtml(example.html),
    );
  });
}
