import { describe, expect, test } from "bun:test";

import { createMarkdown, toHtml } from "@analemma/markdown-html";
import {
  MISSING_DIRECTIVE_ATTRIBUTE,
  type MarkdownIssue,
  UNKNOWN_DIRECTIVE_ATTRIBUTE,
  createMarkdownParser,
} from "@analemma/markdown-parser";

import {
  IMAGE_NOT_FOUND,
  type ImageDirectiveOptions,
  type MarkdownImage,
  imageDirective,
  imageFigure,
  imageSyntax,
} from "../image-directive";

const harbor: MarkdownImage = {
  src: "/media/harbor-1280.avif",
  width: 1280,
  height: 853,
  alt: "港の朝",
};

const IMAGES = new Map([["harbor", harbor]]);

const missing: MarkdownImage = {
  src: "/media/missing.svg",
  width: 1200,
  height: 800,
  alt: "画像がありません",
};

const DEFAULTS: ImageDirectiveOptions = { images: IMAGES, missing };

const MISSING_IMG =
  '<img src="/media/missing.svg" width="1200" height="800" alt="画像がありません" loading="lazy" decoding="async">';

/** 描いた結果のうち、テストで確かめるもの。 */
type Outcome = {
  /** HTML の文字列。 */
  readonly html: string;
  /** 誤り。 */
  readonly issues: readonly MarkdownIssue[];
};

const render = (source: string, options = DEFAULTS): Outcome => {
  const markdown = createMarkdown({ directives: [imageDirective(options)] });
  const document = markdown.parse(source);

  return {
    html: toHtml(markdown.render(document)),
    issues: markdown.findIssues(document),
  };
};

describe("画像を描く", () => {
  test("一覧から引いた URL・幅・高さ・alt を持つ img を、figure に入れること", () => {
    expect(render("::image{#harbor}")).toEqual({
      html: '<figure><img src="/media/harbor-1280.avif" width="1280" height="853" alt="港の朝" loading="lazy" decoding="async"></figure>',
      issues: [],
    });
  });

  test("`[ ]` の中を、figcaption にすること", () => {
    expect(render("::image[港の**朝**]{#harbor}").html).toContain(
      "<figcaption>港の<strong>朝</strong></figcaption></figure>",
    );
  });

  test("幅ごとの候補があれば、srcset と sizes を書くこと", () => {
    const images = new Map([
      [
        "harbor",
        {
          ...harbor,
          sources: [
            { url: "/media/harbor-640.avif", width: 640 },
            { url: "/media/harbor-1280.avif", width: 1280 },
          ],
        },
      ],
    ]);

    expect(
      render("::image{#harbor}", {
        images,
        missing,
        render: imageFigure({ sizes: "(min-width: 48rem) 40rem, 100vw" }),
      }).html,
    ).toContain(
      'srcset="/media/harbor-640.avif 640w, /media/harbor-1280.avif 1280w" sizes="(min-width: 48rem) 40rem, 100vw"',
    );
  });

  test("幅ごとの候補が無ければ、sizes を書かないこと", () => {
    expect(
      render("::image{#harbor}", {
        images: IMAGES,
        missing,
        render: imageFigure({ sizes: "100vw" }),
      }).html,
    ).not.toContain("sizes");
  });

  test("alt が空の画像にも、空の alt を書くこと", () => {
    const images = new Map([["harbor", { ...harbor, alt: "" }]]);

    expect(render("::image{#harbor}", { images, missing }).html).toContain(
      ' alt="" ',
    );
  });

  test("alt とキャプションに書いた script を、動かない HTML にすること", () => {
    const attack = '"><img src="x" onerror="alert(1)">';
    const images = new Map([["harbor", { ...harbor, alt: attack }]]);

    const { html } = render(`::image[${attack}]{#harbor}`, { images, missing });
    expect(html).toContain(
      ' alt="&#x22;><img src=&#x22;x&#x22; onerror=&#x22;alert(1)&#x22;>" ',
    );
    expect(html).toContain('<figcaption>"><img src="x"></figcaption>');
  });
});

// ---------------------------------------------
// 引用と箇条書き
// ---------------------------------------------

describe("入れ子の表と画像", () => {
  test("引用の中の箇条書きに、表・外の画像・キャプションのある画像を順に描くこと", () => {
    const source = [
      "> - | 名前 | 値 |",
      ">   | --- | ---: |",
      ">   | 港 | 1 |",
      "> - ![図](a.png)",
      "> - ::image[港の**朝**]{#harbor}",
    ].join("\n");

    const { html, issues } = render(source);
    expect(issues).toEqual([]);
    expect(html.replaceAll("\n", "")).toBe(
      [
        "<blockquote><ul><li><table>",
        '<thead><tr><th>名前</th><th align="right">値</th></tr></thead>',
        '<tbody><tr><td>港</td><td align="right">1</td></tr></tbody>',
        '</table></li><li><img src="a.png" alt="図"></li>',
        '<li><figure><img src="/media/harbor-1280.avif" width="1280" height="853" alt="港の朝" loading="lazy" decoding="async">',
        "<figcaption>港の<strong>朝</strong></figcaption></figure></li></ul></blockquote>",
      ].join(""),
    );
  });

  test("番号つきの箇条書きの中の引用にも、画像と表を収めること", () => {
    const source =
      "1. > ::image[港]{#harbor}\n   >\n   > | 題 |\n   > | --- |\n   > | 本文 |";

    const { html, issues } = render(source);
    expect(issues).toEqual([]);
    const compact = html.replaceAll("\n", "");
    expect(compact).toStartWith("<ol><li><blockquote><figure>");
    expect(compact).toContain("<figcaption>港</figcaption></figure><table>");
    expect(compact).toEndWith("</table></blockquote></li></ol>");
  });
});

// ---------------------------------------------
// 画像の一覧と書き方の検査
// ---------------------------------------------

describe("一覧に無い画像", () => {
  test("渡した専用の画像とキャプションを描き、ID を付けて誤りにすること", () => {
    const source = "前\n\n::image[説明]{#gone}\n\n後";

    expect(render(source)).toEqual({
      html: `<p>前</p>\n<figure>${MISSING_IMG}<figcaption>説明</figcaption></figure>\n<p>後</p>`,
      issues: [
        {
          code: IMAGE_NOT_FOUND,
          start: 3,
          end: source.indexOf("\n\n後"),
          values: { id: "gone" },
        },
      ],
    });
  });

  test("キャプションが無ければ、専用の画像だけを描くこと", () => {
    expect(render("::image{#gone}").html).toBe(
      `<figure>${MISSING_IMG}</figure>`,
    );
  });

  test("描き方を替えても、専用の画像を同じ関数で描くこと", () => {
    expect(
      render("::image[説明]{#gone}", {
        images: IMAGES,
        missing,
        render: ({ alt }, caption) => [
          {
            type: "element",
            tagName: "picture",
            properties: { title: alt },
            children: [...caption],
          },
        ],
      }).html,
    ).toBe('<picture title="画像がありません">説明</picture>');
  });

  test("どこからも引かれていない脚注の中の画像は、HTML にならないので、誤りにしないこと", () => {
    expect(render("本文\n\n[^a]: 脚注\n\n    ::image{#gone}")).toEqual({
      html: "<p>本文</p>",
      issues: [],
    });
  });

  test("本文から引いた脚注の中の、一覧に無い画像を、誤りにすること", () => {
    expect(
      render("本文[^a]\n\n[^a]: 脚注\n\n    ::image{#gone}").issues.map(
        ({ code }) => code,
      ),
    ).toEqual([IMAGE_NOT_FOUND]);
  });
});

describe("描き方の差し替え", () => {
  test("描く関数を渡すと、画像と `[ ]` の中から、その関数が作った要素を置くこと", () => {
    expect(
      render("::image[港の**朝**]{#harbor}", {
        images: IMAGES,
        missing,
        render: (image, caption) => [
          {
            type: "element",
            tagName: "picture",
            properties: { title: image.alt },
            children: [...caption],
          },
        ],
      }).html,
    ).toBe('<picture title="港の朝">港の<strong>朝</strong></picture>');
  });
});

describe("書き方だけを渡した解析", () => {
  test("画像の一覧が無くても、画像の directive を構文木に残し、書き方の誤りを返すこと", () => {
    const { issues, tree } = createMarkdownParser({
      directives: [imageSyntax],
    }).parse("::image{#harbor}\n\n::image");

    expect(tree.children.map((node) => node.type)).toEqual([
      "leafDirective",
      "paragraph",
    ]);
    expect(issues.map(({ code }) => code)).toEqual([
      MISSING_DIRECTIVE_ATTRIBUTE,
    ]);
  });
});

describe("書き方の誤り", () => {
  test("ID が無ければ誤りにし、書いた文字に戻すこと", () => {
    expect(render("::image[説明]")).toEqual({
      html: "<p>::image[説明]</p>",
      issues: [
        {
          code: MISSING_DIRECTIVE_ATTRIBUTE,
          start: 0,
          end: 11,
          values: { name: "image", attribute: "id" },
        },
      ],
    });
  });

  test("ID が空なら誤りにし、書いた文字に戻すこと", () => {
    const source = '::image{id=""}';

    expect(render(source)).toEqual({
      html: `<p>${source}</p>`,
      issues: [
        {
          code: MISSING_DIRECTIVE_ATTRIBUTE,
          start: 0,
          end: source.length,
          values: { name: "image", attribute: "id" },
        },
      ],
    });
  });

  test("ID のほかの属性を誤りにし、書いた文字に戻すこと", () => {
    expect(render("::image{#harbor .wide}")).toEqual({
      html: "<p>::image{#harbor .wide}</p>",
      issues: [
        {
          code: UNKNOWN_DIRECTIVE_ATTRIBUTE,
          start: 0,
          end: 22,
          values: { name: "image", attribute: "class" },
        },
      ],
    });
  });
});
