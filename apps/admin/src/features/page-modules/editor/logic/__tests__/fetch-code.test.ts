import { describe, expect, test } from "bun:test";

import { toFetchCode } from "@/features/page-modules/editor/logic/fetch-code";

describe("toFetchCode", () => {
  test("種類の名前を camelCase の変数にし、slug を文字列で渡す", () => {
    expect(toFetchCode({ kind: "article-list", slug: "notes" })).toBe(
      'pageModules.get(articleList, "notes")',
    );
  });

  test("slug が空の間は、仮の slug を出す", () => {
    expect(toFetchCode({ kind: "about", slug: "" })).toBe(
      'pageModules.get(about, "slug")',
    );
  });

  test("入力中の slug の引用符を、コードを壊さない形にする", () => {
    expect(toFetchCode({ kind: "about", slug: 'a"b' })).toBe(
      String.raw`pageModules.get(about, "a\"b")`,
    );
  });
});
