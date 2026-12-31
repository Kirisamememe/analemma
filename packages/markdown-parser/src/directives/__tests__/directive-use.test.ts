import { expect, test } from "bun:test";

import { createMarkdownParser } from "../../create-markdown-parser";
import { directiveUses } from "../directive-use";

const parser = createMarkdownParser({
  directives: [
    { name: "image" },
    {
      name: "video",
      check: ({ attributes }) =>
        attributes["id"] === undefined ? [{ code: "missing-id" }] : [],
    },
  ],
});

const usesOf = (source: string): unknown => directiveUses(parser.parse(source));

test("本文に書かれた directive を、出てくる順に、名前と属性で返すこと", () => {
  expect(usesOf("::video{#v}\n\n本文\n\n::image[説明]{#a .wide}")).toEqual([
    { name: "video", attributes: { id: "v" } },
    { name: "image", attributes: { id: "a", class: "wide" } },
  ]);
});

test("値の無い属性を、空の文字列で返すこと", () => {
  expect(usesOf("::image{#a wide}")).toEqual([
    { name: "image", attributes: { id: "a", wide: "" } },
  ]);
});

test("引用・箇条書き・container の中の directive も、返すこと", () => {
  expect(
    usesOf(
      "> ::image{#a}\n\n- 一つ目\n\n  ::image{#b}\n\n:::note\n::image{#c}\n:::",
    ),
  ).toEqual([
    { name: "image", attributes: { id: "a" } },
    { name: "image", attributes: { id: "b" } },
    { name: "image", attributes: { id: "c" } },
  ]);
});

test("定義に無い名前の directive と、構文に誤りのある directive を、返さないこと", () => {
  expect(usesOf("::audio{#x}\n\n::video\n\n::image{#a}")).toEqual([
    { name: "image", attributes: { id: "a" } },
  ]);
});

test("directive の無い本文では、空の一覧を返すこと", () => {
  expect(
    usesOf("# 見出し\n\n本文 :image と ![海](https://example.com/a.jpg)"),
  ).toEqual([]);
});
