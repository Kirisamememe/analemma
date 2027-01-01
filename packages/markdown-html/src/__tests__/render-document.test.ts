import { describe, expect, test } from "bun:test";

import { type MarkdownOptions, createMarkdown } from "../create-markdown";
import type { DirectiveDefinition } from "../directives/directive-definition";
import { toHtml } from "../to-html";

const NOT_FOUND = "not-found";

const figure: DirectiveDefinition = {
  name: "figure",
  resolve: ({ attributes }) =>
    attributes["id"] === "missing"
      ? { fault: { code: NOT_FOUND, values: { id: "missing" } } }
      : {
          render: (children) => [
            {
              type: "element",
              tagName: "figure",
              properties: { className: ["wide"], dataId: attributes["id"] },
              children: [...children],
            },
          ],
        },
};

const DEFAULTS: MarkdownOptions = { directives: [figure] };

/** 描いた結果のうち、テストで確かめるもの。 */
type Outcome = {
  /** HTML の文字列。 */
  readonly html: string;
  /** 誤りのコード。 */
  readonly codes: readonly string[];
};

const render = (source: string, options = DEFAULTS): Outcome => {
  const markdown = createMarkdown(options);
  const document = markdown.parse(source);

  return {
    html: toHtml(markdown.render(document)),
    codes: markdown.findIssues(document).map(({ code }) => code),
  };
};

test("描く関数と誤りの両方を返した directive は、描いたうえで、誤りにもすること", () => {
  const substitute: DirectiveDefinition = {
    name: "figure",
    resolve: () => ({
      render: (children) => [
        {
          type: "element",
          tagName: "figure",
          properties: {},
          children: [...children],
        },
      ],
      fault: { code: NOT_FOUND },
    }),
  };

  expect(render("::figure[港]{#gone}", { directives: [substitute] })).toEqual({
    html: "<figure>港</figure>",
    codes: [NOT_FOUND],
  });
});

describe("Markdown の記法", () => {
  test("見出し・強調・リンクを、HTML の要素にすること", () => {
    expect(render("# 夏の**記録**\n\n[港](/harbor)に着いた。").html).toBe(
      '<h1>夏の<strong>記録</strong></h1>\n<p><a href="/harbor">港</a>に着いた。</p>',
    );
  });

  test("コードブロックの言語を、code の class と、pre の data-language に残すこと", () => {
    expect(render("```ts\nconst a = 1;\n```").html).toBe(
      '<pre data-language="ts"><code class="language-ts">const a = 1;\n</code></pre>',
    );
  });

  test("言語を書かないコードブロックと、インラインコードには、data-language を付けないこと", () => {
    expect(render("```\nx\n```\n\n`ts`").html).toBe(
      "<pre><code>x\n</code></pre>\n<p><code>ts</code></p>",
    );
  });

  test("本文0行のフェンスと、空の行が1行あるフェンスを区別すること", () => {
    expect(render("~~~js\n~~~").html).toBe(
      '<pre data-language="js"><code class="language-js"></code></pre>',
    );
    expect(render("~~~js\n\n~~~").html).toBe(
      '<pre data-language="js"><code class="language-js">\n</code></pre>',
    );
  });

  test("コードフェンスの直後の空行を、隣に HTML があってもコード本文に残すこと", () => {
    expect(render("~~~ts\n\n  x\n~~~\n\n<em>後</em>").html).toBe(
      '<pre data-language="ts"><code class="language-ts">\n  x\n</code></pre>\n<p><em>後</em></p>',
    );
  });

  test("脚注の中のコードフェンスの直後の空行も、コード本文に残すこと", () => {
    expect(
      render("本文[^a]\n\n[^a]: 脚注\n\n    ~~~ts\n\n    x\n    ~~~").html,
    ).toContain(
      '<pre data-language="ts"><code class="language-ts">\nx\n</code></pre>',
    );
  });

  test("textarea の中に、行をまたいで書いたタグを、文字のまま残すこと", () => {
    expect(render("<textarea>\n<p>前</p>\n<p>後</p>\n</textarea>").html).toBe(
      "&#x3C;p>前&#x3C;/p>\n&#x3C;p>後&#x3C;/p>\n",
    );
  });

  test("表の列の寄せ方を、セルの align 属性に残すこと", () => {
    expect(render("| 名前 | 値 |\n| :--- | ---: |\n| a | 1 |").html).toContain(
      '<td align="right">1</td>',
    );
  });

  test("タスクのチェックボックスを、項目の先頭でも途中でも、誤り無しで描くこと", () => {
    expect(render("- [ ] 準備\n- 手順\n\n  [x] **完了**")).toEqual({
      html: '<ul class="contains-task-list">\n<li class="task-list-item">\n<p><input type="checkbox" disabled> 準備</p>\n</li>\n<li>\n<p>手順</p>\n<p><input type="checkbox" disabled checked> <strong>完了</strong></p>\n</li>\n</ul>',
      codes: [],
    });
  });

  test("参照リンクを、定義の URL へのリンクにすること", () => {
    expect(render("着いたのは[港][map]。\n\n[map]: /summer").html).toBe(
      '<p>着いたのは<a href="/summer">港</a>。</p>',
    );
  });
});

describe("脚注", () => {
  const source = "本文[^a]と、もう一度[^a]。\n\n[^a]: 脚注の中身。";

  test("参照のリンク先と、脚注の id が一致すること", () => {
    const { html } = render(source);

    expect(html).toContain('href="#user-content-fn-a"');
    expect(html).toContain('<li id="user-content-fn-a">');
  });

  test("本文へ戻るリンク先と、参照の id が一致すること", () => {
    const { html } = render(source);

    expect(html).toContain('href="#user-content-fnref-a"');
    expect(html).toContain('id="user-content-fnref-a"');
    expect(html).toContain('href="#user-content-fnref-a-2"');
    expect(html).toContain('id="user-content-fnref-a-2"');
  });

  test("渡した見出しと、戻るリンクの名前を使うこと", () => {
    const { html } = render(source, {
      footnotes: {
        heading: "脚注",
        back: (footnote, reference) =>
          `脚注 ${String(footnote)} の参照 ${String(reference)} へ戻る`,
      },
    });

    expect(html).toContain(">脚注</h2>");
    expect(html).toContain('aria-label="脚注 1 の参照 1 へ戻る"');
    expect(html).toContain('aria-label="脚注 1 の参照 2 へ戻る"');
  });
});

describe("directive", () => {
  test("定義が描いた要素を、directive の場所に置くこと", () => {
    expect(render("前\n\n::figure[港の**朝**]{#a}\n\n後").html).toBe(
      '<p>前</p>\n<figure class="wide" data-id="a">港の<strong>朝</strong></figure>\n<p>後</p>',
    );
  });

  test("許可した HTML の要素の中でも、directive を描くこと", () => {
    expect(
      render("<details><summary>詳細</summary>\n\n::figure{#a}\n\n</details>")
        .html,
    ).toBe(
      '<details><summary>詳細</summary>\n<figure class="wide" data-id="a"></figure>\n</details>',
    );
  });

  test("`[ ]` の中の、許可していない HTML を消してから、定義に渡すこと", () => {
    const { codes, html } = render(
      "::figure[<script>alert(1)</script><b onclick=x>太字</b>]{#a}",
    );

    expect(html).toBe('<figure class="wide" data-id="a"><b>太字</b></figure>');
    expect(codes).toEqual([
      "disallowed-html-element",
      "disallowed-html-attribute",
    ]);
  });

  test("`[ ]` の中で閉じていない要素が、後ろの本文を巻き込まないこと", () => {
    expect(render("::figure[<div>閉じない]{#a}\n\n後ろの段落").html).toBe(
      '<figure class="wide" data-id="a"><div>閉じない</div></figure>\n<p>後ろの段落</p>',
    );
  });

  test("`[ ]` の中の参照リンクと脚注を、本文の定義から引くこと", () => {
    const { html } = render(
      "::figure[出典[^1]と[地図][map]]{#a}\n\n[^1]: 中身。\n\n[map]: /map",
    );

    expect(html).toContain('<a href="/map">地図</a>');
    expect(html).toContain('href="#user-content-fn-1"');
  });

  test("描けない directive を誤りにし、何も置かないこと", () => {
    expect(render("前\n\n::figure[説明]{#missing}\n\n後")).toEqual({
      html: "<p>前</p>\n<p>後</p>",
      codes: [NOT_FOUND],
    });
  });

  test("描けない directive の `[ ]` の中だけで参照した脚注を、残さないこと", () => {
    expect(
      render("本文。\n\n::figure[出典[^1]]{#missing}\n\n[^1]: 中身。").html,
    ).toBe("<p>本文。</p>");
  });

  test("本文に、placeholder の要素の名前の候補と同じ名前の要素を書いても、directive として描かないこと", () => {
    const { codes, html } = render(
      '<markdown-directive data-index="0">偽</markdown-directive>\n\n::figure{#a}',
    );

    expect(html).toBe('<p>偽</p>\n<figure class="wide" data-id="a"></figure>');
    expect(codes).toEqual(["disallowed-html-element"]);
  });
});

describe("本文の中の id か name を指すリンク", () => {
  test("本文に書いた id を指すリンク先を、id に付いた文字列に合わせること", () => {
    expect(
      render('[前の節](#section-a)\n\n<h2 id="section-a">見出し</h2>').html,
    ).toBe(
      '<p><a href="#user-content-section-a">前の節</a></p>\n<h2 id="user-content-section-a">見出し</h2>',
    );
  });

  test("本文に書いた name を指すリンクも、合わせること", () => {
    expect(render('<a name="top"></a>\n\n[戻る](#top)').html).toContain(
      '<a href="#user-content-top">戻る</a>',
    );
  });

  test("ASCII でない id を指すリンクも、合わせること", () => {
    expect(render('[節へ](#節)\n\n<h2 id="節">節</h2>').html).toContain(
      '<a href="#user-content-%E7%AF%80">節へ</a>',
    );
  });

  test("percent-encoding で書いたリンク先も、デコードした名前が本文にあれば、合わせること", () => {
    expect(
      render('[節へ](#sec%3Aintro)\n\n<h2 id="sec:intro">はじめに</h2>').html,
    ).toContain('<a href="#user-content-sec%3Aintro">節へ</a>');
  });

  test("HTML のリンクに、ASCII でない名前をそのまま書いても、脚注の id に合わせること", () => {
    expect(
      render('<a href="#fn-注">脚注へ</a>\n\n本文[^注]\n\n[^注]: 脚注の本文。')
        .html,
    ).toContain('<a href="#user-content-fn-注">脚注へ</a>');
  });

  test("percent-encoding をデコードできず、書かれたままの名前も本文に無いときは、リンク先を変えないこと", () => {
    expect(
      render('<a href="#%E3%81">x</a>\n\n<h2 id="a">a</h2>').html,
    ).toContain('<a href="#%E3%81">x</a>');
  });

  test("描けない directive の `[ ]` の中の id は、リンク先に数えないこと", () => {
    expect(
      render('[上へ](#top)\n\n::figure[<b id="top">上</b>]{#missing}').html,
    ).toBe('<p><a href="#top">上へ</a></p>');
  });

  test("`[ ]` の中のリンクも、本文の id に合わせること", () => {
    expect(
      render('::figure[[上へ](#top)]{#a}\n\n<h2 id="top">上</h2>').html,
    ).toContain('<a href="#user-content-top">上へ</a>');
  });

  test("本文に無い id を指すリンクは、変えないこと", () => {
    expect(render("[上へ](#page-top)").html).toBe(
      '<p><a href="#page-top">上へ</a></p>',
    );
  });
});
