import { expect, test } from "bun:test";

import { createMarkdown } from "../../create-markdown";
import type { DirectiveDefinition } from "../../directives/directive-definition";

const NOT_FOUND = "not-found";

const figure: DirectiveDefinition = {
  name: "figure",
  resolve: ({ attributes: { id } }) =>
    id === "missing"
      ? { fault: { code: NOT_FOUND, values: { id } } }
      : { render: () => [] },
};

const { findIssues, parse } = createMarkdown({ directives: [figure] });

/** 誤りのコードと、誤りが指す本文の文字。 */
const foundIn = (source: string): [code: string, written: string][] =>
  findIssues(parse(source)).map(({ code, end, start }) => [
    code,
    source.slice(start, end),
  ]);

test("directive の定義が返した誤りに、定義の返した値を付けること", () => {
  expect(findIssues(parse("前\n\n::figure[説明]{#missing}"))).toEqual([
    { code: NOT_FOUND, start: 3, end: 25, values: { id: "missing" } },
  ]);
});

test("解析で見つけた誤りと、HTML にするときの誤りを、本文の順に並べること", () => {
  expect(
    foundIn(
      "<blink>a</blink>\n\n::video{#v}\n\n::figure{#missing}\n\n<font>b</font>",
    ),
  ).toEqual([
    ["disallowed-html-element", "<blink>"],
    ["unknown-directive", "::video{#v}"],
    [NOT_FOUND, "::figure{#missing}"],
    ["disallowed-html-element", "<font>"],
  ]);
});

test("何も置かない描き方を返す directive でも、`[ ]` の中の HTML を検査すること", () => {
  expect(foundIn('前\n\n::figure[<span class="x">説明</span>]{#a}')).toEqual([
    ["disallowed-html-attribute", '<span class="x">'],
  ]);
});

test.each([
  {
    label: "`[ ]` の中の HTML",
    source: '::figure[<span class="x">説明</span>]{#missing}',
    directive: '::figure[<span class="x">説明</span>]{#missing}',
    issue: ["disallowed-html-attribute", '<span class="x">'],
  },
  {
    label: "`[ ]` の中の参照リンクのリンク先",
    source:
      "::figure[[問い合わせ先][tel]]{#missing}\n\n[tel]: tel:+81312345678",
    directive: "::figure[[問い合わせ先][tel]]{#missing}",
    issue: ["disallowed-html-attribute", "[問い合わせ先][tel]"],
  },
  {
    label: "`[ ]` の中だけで参照した脚注の中身",
    source: "::figure[出典[^1]]{#missing}\n\n[^1]: <blink>中身</blink>",
    directive: "::figure[出典[^1]]{#missing}",
    issue: ["disallowed-html-element", "<blink>"],
  },
] as const)(
  "描けない directive でも、$labelを検査すること",
  ({ directive, issue, source }) => {
    expect(foundIn(source)).toEqual([[NOT_FOUND, directive], [...issue]]);
  },
);

test.each([
  {
    label: "閉じた要素",
    source:
      "本文[^1]\n\n::figure[出典[^1]]{#missing}\n\n[^1]: <blink>中身</blink>",
    directive: "::figure[出典[^1]]{#missing}",
    issue: ["disallowed-html-element", "<blink>"],
  },
  {
    label: "閉じていない要素",
    source:
      '本文[^1]\n\n::figure[出典[^1]]{#missing}\n\n[^1]: <div class="x">中身',
    directive: "::figure[出典[^1]]{#missing}",
    issue: ["disallowed-html-attribute", '<div class="x">'],
  },
  {
    label: "定義とは逆の順に参照した脚注の、閉じていない要素",
    source:
      '本文[^b]と[^a]\n\n::figure[出典[^b]]{#missing}\n\n[^a]: <span>注釈A</span>\n\n[^b]: <div class="x">注釈B',
    directive: "::figure[出典[^b]]{#missing}",
    issue: ["disallowed-html-attribute", '<div class="x">'],
  },
] as const)(
  "本文と、描けない directive の両方から参照した脚注の誤りを、1つだけ返すこと($label)",
  ({ directive, issue, source }) => {
    expect(foundIn(source)).toEqual([[NOT_FOUND, directive], [...issue]]);
  },
);
