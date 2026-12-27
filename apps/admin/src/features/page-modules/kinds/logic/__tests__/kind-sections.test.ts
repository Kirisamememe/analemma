import { expect, test } from "bun:test";

import { countByKind, splitKinds } from "../kind-sections";

test("種類を、渡した順のまま、プリセットと公開サイトが定義したものに分ける", () => {
  const [about, articleList, gear] = [
    { name: "about" },
    { name: "article-list" },
    { name: "gear" },
  ];

  expect(splitKinds([about, articleList, gear])).toEqual({
    presets: [articleList],
    customs: [about, gear],
  });
});

test("ページモジュールの無い種類は、件数に含めない", () => {
  const counts = countByKind([
    { kind: "article-list" },
    { kind: "about" },
    { kind: "article-list" },
  ]);

  expect(Object.fromEntries(counts)).toEqual({ "article-list": 2, about: 1 });
});
