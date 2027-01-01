import { expect, test } from "bun:test";

import { imageIds } from "../image-ids";

test("画像の ID を、本文に出てくる順に返すこと", () => {
  expect(imageIds("::image{#b}\n\n本文\n\n::image[説明]{#a}")).toEqual([
    "b",
    "a",
  ]);
});

test("同じ画像を2回使っても、ID を1つだけ返すこと", () => {
  expect(imageIds("::image{#a}\n\n::image{#b}\n\n::image{#a}")).toEqual([
    "a",
    "b",
  ]);
});

test("引用・箇条書き・定義に無い container の中の画像も、数えること", () => {
  expect(
    imageIds(
      "> ::image{#a}\n\n- 一つ目\n\n  ::image{#b}\n\n:::note\n::image{#c}\n:::",
    ),
  ).toEqual(["a", "b", "c"]);
});

test("構文に誤りのある画像と、ほかの directive を、数えないこと", () => {
  expect(
    imageIds('::image\n\n::image{id=""}\n\n::image{#a .wide}\n\n::video{#v}'),
  ).toEqual([]);
});

test("外部 URL の画像を、数えないこと", () => {
  expect(imageIds("![海](https://example.com/sea.jpg)")).toEqual([]);
});
