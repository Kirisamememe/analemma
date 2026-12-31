import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "../../create-markdown-parser";
import { attributesOf } from "../directive-attributes";

const published = (braces: string): Readonly<Record<string, string>> => {
  const seen: Readonly<Record<string, string>>[] = [];

  createMarkdownParser({
    directives: [
      {
        name: "sample",
        check: ({ attributes }) => {
          seen.push(attributes);

          return [];
        },
      },
    ],
  }).parse(`::sample${braces}`);

  return seen[0] ?? {};
};

describe("directive の属性", () => {
  test("`#` で書いた ID と、`.` で書いた class を、名前と値にして読むこと", () => {
    expect(attributesOf("{#abc .wide .tall}")).toEqual({
      id: "abc",
      class: "wide tall",
    });
  });

  test("名前と値を、`=` の前後の空白と、引用符を除いて読むこと", () => {
    expect(
      attributesOf("{id = abc title=\"a b\" lang='ja' width=400}"),
    ).toEqual({ id: "abc", title: "a b", lang: "ja", width: "400" });
  });

  test("値の無い属性は、空の値にすること", () => {
    expect(attributesOf("{open}")).toEqual({ open: "" });
  });

  test("同じ名前を2つ書いたら、後ろの値にすること", () => {
    expect(attributesOf("{#a#b}")).toEqual({ id: "b" });
    expect(attributesOf("{#a id=c}")).toEqual({ id: "c" });
  });

  test("属性の無い `{}` は、空にすること", () => {
    expect(attributesOf("{}")).toEqual({});
  });

  test("`}` の直前の、引用符で囲んだ値を読むこと", () => {
    expect(attributesOf('{id="abc"}')).toEqual({ id: "abc" });
    expect(attributesOf("{id='abc'}")).toEqual({ id: "abc" });
    expect(attributesOf('{a="}"}')).toEqual({ a: "}" });
  });

  test("属性の文字参照をデコードして、空の class に次の値を足すこと", () => {
    expect(
      attributesOf('{#a&amp;b class="" .wide title="&lt;図&gt;"}'),
    ).toEqual({
      id: "a&b",
      class: "wide",
      title: "<図>",
    });
  });

  test.each([
    "{#abc .wide .tall}",
    "{id = abc title=\"a b\" lang='ja' width=400}",
    "{open}",
    "{#a#b}",
    "{#a id=c}",
    "{}",
    '{id="abc"}',
    "{id='abc'}",
    '{a="}"}',
    "{a='b\"c'}",
    "{#a .b c=d e=\"f g\" h='i'}",
  ])("公開サイトと同じ解析器と、同じ名前と値にすること(%s)", (braces) => {
    expect(attributesOf(braces)).toEqual(published(braces));
  });
});
