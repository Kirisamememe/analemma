import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "../../create-markdown-parser";
import { manuscriptOf } from "../../parse/context";
import {
  collectReferences,
  footnoteTarget,
  linkTarget,
} from "../inline/references";
import { markdownSyntax } from "../markdown-syntax";

/** 本文の文字列の中の位置を持つ点。 */
type OffsetPoint = {
  /** 本文の文字列の中の位置。 */
  readonly offset?: number | undefined;
};

/** 公開サイトと同じ解析器の構文木のノードのうち、比較に使うもの。 */
type PublishedNode = {
  /** ノードの名前。 */
  readonly type: string;
  /** 本文の中の位置。 */
  readonly position?:
    | {
        /** 始まり。 */
        readonly start: OffsetPoint;
        /** 終わり。 */
        readonly end: OffsetPoint;
      }
    | undefined;
  /** 子のノード。 */
  readonly children?: readonly PublishedNode[] | undefined;
};

const published = createMarkdownParser({ directives: [{ name: "image" }] });

const EDITOR_KINDS: Readonly<Record<string, string>> = {
  FootnoteReference: "footnote",
  Link: "link",
  Image: "image",
  Emphasis: "emphasis",
  StrongEmphasis: "strong",
  Strikethrough: "delete",
};

const PUBLISHED_KINDS: Readonly<Record<string, string>> = {
  emphasis: "emphasis",
  strong: "strong",
  delete: "delete",
  footnoteReference: "footnote",
  link: "link",
  linkReference: "link",
  image: "image",
  imageReference: "image",
};

const DEFINITIONS =
  "\n\n[^1]: 定義\n\n[^2]: 定義\n\n[^注]: 定義\n\n[ref]: https://example.com";

const readByEditor = (source: string): string[] => {
  const found: string[] = [];

  const tree = markdownSyntax.parse(source);
  const manuscript = manuscriptOf(source);

  const context = {
    ...manuscript,
    definitions: collectReferences(tree, manuscript),
  };

  tree.iterate({
    enter: ({ from, name, to, node }) => {
      if (
        ((name === "Link" || name === "Image") &&
          linkTarget(node, context) === undefined) ||
        (name === "FootnoteReference" &&
          footnoteTarget(node, context) === undefined)
      ) {
        return true;
      }

      const kind = EDITOR_KINDS[name];

      if (kind !== undefined) {
        found.push(`${kind}:${source.slice(from, to)}`);
      }

      return name !== "Image";
    },
  });

  return found;
};

const publishedInlines = (
  { children = [], position, type }: PublishedNode,
  source: string,
): string[] => {
  const kind = PUBLISHED_KINDS[type];

  const own =
    kind === undefined
      ? []
      : [
          `${kind}:${source.slice(position?.start.offset, position?.end.offset)}`,
        ];

  return [
    ...own,
    ...children.flatMap((child) => publishedInlines(child, source)),
  ];
};

const readByPublished = (source: string): string[] =>
  publishedInlines(published.parse(source).tree, source);

describe("公開サイトと同じ解析器との、インライン記法の比較", () => {
  for (const [label, source] of [
    ["文の途中と、強調の中の脚注の参照", "本文[^1]と、**強調[^注]**の中。"],
    ["隣り合う脚注の参照", "[^1][^2]"],
    ["見出しの中の脚注の参照", "# 見出し[^1]"],
    ["表のセルの中の脚注の参照", "| a[^1] | b |\n| - | - |\n| 1 | 2 |"],
    ["取り消し線の中の脚注の参照", "~~消す[^1]~~"],
    ["リンクの文字の中の脚注の参照", "[文字[^1]続き](https://example.com)"],
    ["参照リンクの文字の中の脚注の参照", "[文字[^1]][ref]"],
    ["脚注の定義の中の脚注の参照", "[^3]: 参照[^2]"],
    ["半角の感嘆符の直後の脚注の参照", "要確認![^1]"],
    ["2つの半角の感嘆符の直後の脚注の参照", "要確認!![^1]"],
    ["半角の感嘆符の直後の脚注の参照が、2つ続くもの", "![^1]![^2]"],
    ["半角の感嘆符の直後に、隣り合う脚注の参照が続くもの", "要確認![^1][^2]"],
    ["半角の感嘆符と、脚注の参照と、空の角括弧", "要確認![^1][]"],
    ["全角の感嘆符の直後の脚注の参照", "要確認！[^1]"],
    ["alt が脚注の名前の形の画像", "![^1](https://example.com/a.png)"],
    ["半角の感嘆符と、脚注の名前の形と、定義のある名前", "![^1][ref]"],
    ["脚注の参照の直後の括弧", "[^1](補足)"],
    ["脚注の参照の直後の、定義のある名前", "[^1][ref]"],
    ["定義のある参照リンクの直後の脚注の参照", "[ref][^1]"],
    [
      "リンク先を直接書いたリンクの直後の脚注の参照",
      "[a](https://example.com)[^1]",
    ],
    ["定義の無い角括弧の直後の脚注の参照", "配列[0][^1]"],
    ["空の角括弧の直後の脚注の参照", "配列[][^1]"],
    ["強調を含む角括弧の直後の脚注の参照", "[**a**][^1]"],
    ["`![文字]` の直後の脚注の参照", "![a][^1]"],
    ["定義のある名前を挟んだ脚注の参照", "[a][ref][^1]"],
    [
      "リンクの文字の中の、角括弧と脚注の参照",
      "[配列[0][^1]](https://example.com)",
    ],
    ["参照リンクの文字の中の、角括弧と脚注の参照", "[配列[0][^1]][ref]"],
    [
      "リンクの文字の中の、`![文字]` と脚注の参照",
      "[見出し ![図][^1]](https://example.com)",
    ],
    ["角括弧と脚注の参照の後ろの、閉じる角括弧", "配列[0][^1] と 値]"],
    [
      "リンクを含む角括弧の直後の脚注の参照",
      "[x [a](https://example.com) y][^1] z](行き先)",
    ],
    ["インラインコードの中の、脚注の参照に似た形", "`[^1]`"],
    ["escape した、脚注の参照に似た形", String.raw`\[^1]`],
    ["HTML の属性の中の、脚注の参照に似た形", '<span title="[^1]">文字</span>'],
    ["リンク先の中の、脚注の参照に似た形", "[a]([^1])"],
    [
      "名前に、escape した角括弧がある脚注の参照",
      String.raw`[^a\]b]` + "\n\n" + String.raw`[^a\]b]: 定義`,
    ],
    [
      "半角の感嘆符の直後の、名前に escape した角括弧がある脚注の参照",
      String.raw`![^a\]b]` + "\n\n" + String.raw`[^a\]b]: 定義`,
    ],
    ["名前に全角の空白がある脚注の参照", "[^注　釈]\n\n[^注　釈]: 定義"],
    ["名前に `^` が続く脚注の参照", "[^^1]\n\n[^^1]: 定義"],
    ["定義と、大文字と小文字が違う名前の脚注の参照", "[^A]\n\n[^a]: 定義"],
  ] as const) {
    test(`「${label}」を読み取った範囲が、公開サイトと同じ解析器の結果と一致すること`, () => {
      const body = `${source}${DEFINITIONS}`;

      expect(readByEditor(body)).toEqual(readByPublished(body));
    });
  }
});

describe("公開サイトと同じ解析器との、強調と取り消し線の比較", () => {
  for (const source of [
    "**「強調」**する",
    "これは**「強調」**です",
    "**強調**する",
    "*強調*と*強調*",
    "**[リンク](https://example.com)**も",
    "**a。**b",
    "**a.**あ",
    "**a.**b",
    "**(a)**b",
    "**한국어**는",
    `**"인용"**는`,
    "**発売決定🎉**2026年春",
    "**発売決定🎉** 2026年春",
    "**葛\u{E0100}**城",
    "「**〰\uFE0E**」",
    "**強調**\u3000次",
    "これは__強調__です",
    "__強調__ です",
    "あ _い_ う",
    "あ_い_う",
    "「_強調_」",
    "foo_bar_baz と __init__",
    "2*3*4 と a * b * c",
    "~~「消す」~~する",
    "あ~~消す~~い",
    "~~ 消す ~~",
    "10~20人、30~40人",
    "~~~3つ~~~の後",
    String.raw`\~~~消す~~`,
    "「~~〰\uFE0E~~」",
    "~~葛\u{E0100}~~城",
    "a**~~b~~**c",
    "a**~b~**c",
    "a~~**b**~~c",
    "**_a_** と *__b__*",
    "**~~a~~** と ~~**b**~~",
    "*a**b* と **a*b**c*",
    "***a*** と ***a**b*",
    "あ**い*う*え**お",
    "あ***い**う*え",
    "*あ~~い*う~~",
    "**a**\n**b** と *c\nd*",
    String.raw`\*a\* と *b\*c*`,
    "`*a*` と *`b`*",
    "<b>*a*</b> と *a<br>b*",
    "[*a*](https://example.com) と *[b](https://example.com)*",
    "*[a*](https://example.com) と [b*](https://example.com)*",
    "[**a**][ref] と **[b][ref]**",
    "| **a** | *b* |\n| - | - |\n| ~~c~~ | d |",
    "# **見出し** と *強調*",
    "- **項目** と *a*\n\n> **引用** の ~~b~~",
    "::image[**強調**「a」と *b*]{#a}",
    "[^3]: **強調** と *a*",
  ]) {
    test(`${JSON.stringify(source)} を読み取った範囲が、公開サイトと同じ解析器の結果と一致すること`, () => {
      const body = `${source}${DEFINITIONS}`;

      expect(readByEditor(body)).toEqual(readByPublished(body));
    });
  }
});

describe("公開サイトと同じ解析器との、記号の前後の文字の比較", () => {
  const OUTSIDE = [
    "",
    " ",
    "\u3000",
    "a",
    "1",
    "あ",
    "漢",
    "한",
    "ｱ",
    "ａ",
    "。",
    "「",
    "」",
    ".",
    "(",
    ")",
    `"`,
    "‘",
    "©",
    "🎉",
    "葛\u{E0100}",
    "〰\uFE0E",
    "a\uFE0E",
    "“\uFE01",
  ];

  const INSIDE = [
    "x",
    "あ",
    "「",
    "」",
    "(",
    ")",
    "。",
    ".",
    "🎉",
    "한",
    " ",
    "〰\uFE0E",
    "葛\u{E0100}",
  ];

  for (const mark of ["*", "**", "_", "__", "~~"]) {
    test(`\`${mark}\` の外側の文字を替えても、読み取った範囲が、公開サイトと同じ解析器の結果と一致すること`, () => {
      const sources = OUTSIDE.flatMap((before) =>
        OUTSIDE.map((after) => `${before}${mark}中${mark}${after}`),
      ).filter((source) => !source.startsWith("* "));

      expect(sources.map((source) => readByEditor(source))).toEqual(
        sources.map((source) => readByPublished(source)),
      );
    });

    test(`\`${mark}\` の内側の文字を替えても、読み取った範囲が、公開サイトと同じ解析器の結果と一致すること`, () => {
      const sources = INSIDE.flatMap((first) =>
        INSIDE.flatMap((last) => [
          `あ${mark}${first}中${last}${mark}い`,
          `a${mark}${first}中${last}${mark}b`,
          `「${mark}${first}中${last}${mark}。`,
        ]),
      );

      expect(sources.map((source) => readByEditor(source))).toEqual(
        sources.map((source) => readByPublished(source)),
      );
    });
  }
});

describe("参照を解決したインライン記法", () => {
  test("定義の無い脚注の参照を本文の文字にすること", () => {
    const source = "定義の無い[^missing]参照";

    expect(readByEditor(source)).toEqual([]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });

  test("定義の無い参照リンクを本文の文字にすること", () => {
    const source = "配列[0]の値";

    expect(readByEditor(source)).toEqual([]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });

  test("名前が空か空白を含む脚注に似た記法を本文の文字にすること", () => {
    const source = `[^] と [^a b]${DEFINITIONS}`;

    expect(readByEditor(source)).toEqual([]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });

  test("画像の URL を読めなければ、未定義の参照形式の画像を本文の文字にすること", () => {
    const source = `要確認![^1](補足 説明)${DEFINITIONS}`;

    expect(readByEditor(source)).toEqual([]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });

  test("定義が無い参照形式の画像を本文の文字にすること", () => {
    const source = `要確認![^1][無い名前]${DEFINITIONS}`;

    expect(readByEditor(source)).toEqual([]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });

  test("数の合わない強調記号でも、成立した強調を読むこと", () => {
    const source = "あ***い****";

    expect(readByEditor(source)).toEqual([
      "emphasis:***い***",
      "strong:**い**",
    ]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });

  test("画像の alt の中の記法を画像の中にまとめること", () => {
    const source = `![図[0][^1]](https://example.com/a.png)${DEFINITIONS}`;

    expect(readByEditor(source)).toEqual([
      "image:![図[0][^1]](https://example.com/a.png)",
    ]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });

  test("画像の alt の中にリンクと脚注の参照があるときも画像にまとめること", () => {
    const source = `![外 [x [a](https://example.com) y][^1]](https://example.com/a.png)${DEFINITIONS}`;

    expect(readByEditor(source)).toEqual([
      "image:![外 [x [a](https://example.com) y][^1]](https://example.com/a.png)",
    ]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });

  test("脚注の参照の直前の角括弧をまたぐ強調を文字として読むこと", () => {
    const source = `*a [b*][^1]${DEFINITIONS}`;

    expect(readByEditor(source)).toEqual(["footnote:[^1]"]);
    expect(readByPublished(source)).toEqual(readByEditor(source));
  });
});

describe("リンクの文字に含まれる角括弧", () => {
  for (const [source, expected] of [
    ["[仕様書 [PDF]](/a.pdf)", ["link:[仕様書 [PDF]](/a.pdf)"]],
    [
      `[図 [PDF]](/a "${"説明".repeat(200)}")`,
      [`link:[図 [PDF]](/a "${"説明".repeat(200)}")`],
    ],
    [`[a${" ".repeat(998)}b]\n\n[a b]: /ref`, []],
    [
      "[[重要] お知らせ](https://example.org)",
      ["link:[[重要] お知らせ](https://example.org)"],
    ],
    ["[仕様書 [PDF]](/a.pdf)\n\n[PDF]: /pdf", ["link:[PDF]"]],
    ["[外 [内](/inner)](/outer)", ["link:[内](/inner)"]],
    ["| [仕様書 [PDF]](/a.pdf) |\n| - |", ["link:[仕様書 [PDF]](/a.pdf)"]],
    ["::image[図 [詳細 [PDF]](/a.pdf)]", ["link:[詳細 [PDF]](/a.pdf)"]],
    ["\uFEFF[外 [内]](/outer)\n\n[内]: /inner", ["link:[内]"]],
    ["> [外 [複数\n> 行]](/outer)\n\n[複数 行]: /inner", ["link:[複数\n> 行]"]],
    ["[link [foo [bar]]](/uri)", ["link:[link [foo [bar]]](/uri)"]],
    ["*foo [bar* baz]", ["emphasis:*foo [bar*"]],
    [
      "[link [foo [bar]]][ref]\n\n[ref]: /uri",
      ["link:[link [foo [bar]]][ref]"],
    ],
    ["[foo][bar][baz]\n\n[baz]: /url", ["link:[bar][baz]"]],
    ["[foo][bar][baz]\n\n[baz]: /url\n[foo]: /url2", ["link:[bar][baz]"]],
  ] as const) {
    test(`${JSON.stringify(source)} のリンクと強調が、公開サイトとエディタで一致すること`, () => {
      expect(readByPublished(source)).toEqual([...expected]);
      expect(readByEditor(source)).toEqual([...expected]);
    });
  }
});

test("インラインの断片を途中の位置から読むと、角括弧を含むリンクをその位置に返すこと", () => {
  const source = "[仕様書 [PDF]](/a.pdf)";
  const [link] = markdownSyntax.parseInline(source, 12);
  expect(markdownSyntax.nodeSet.types[link?.type ?? 0]?.name).toBe("Link");
  expect(link?.from).toBe(12);
  expect(link?.to).toBe(12 + source.length);
});

test("本文の一部を読むと、その範囲の定義から内側のリンクを選ぶこと", () => {
  const prefix = "範囲の外\n";
  const source = "[仕様書 [PDF]](/a.pdf)\n\n[PDF]: /pdf";

  const tree = markdownSyntax.parse(
    prefix + source,
    [],
    [{ from: prefix.length, to: prefix.length + source.length }],
  );

  const link = tree.topNode.getChild("Paragraph")?.getChild("Link");
  expect(source.slice(link?.from, link?.to)).toBe("[PDF]");
});
