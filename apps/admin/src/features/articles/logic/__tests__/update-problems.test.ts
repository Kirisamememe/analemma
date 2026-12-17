import { describe, expect, test } from "bun:test";

import { toUpdateProblems } from "../update-problems";

describe("「更新」で止まった欄の誤り", () => {
  test("足りないか書式の合わない項目ごとに、その欄の誤りを返す", () => {
    expect(
      toUpdateProblems({ _tag: "Incomplete", fields: ["slug", "datetime"] }),
    ).toEqual({
      slug: "articles.editor.problem.slug",
      datetime: "articles.editor.problem.datetime",
    });
    expect(toUpdateProblems({ _tag: "Incomplete", fields: ["title"] })).toEqual(
      { title: "articles.editor.problem.title" },
    );
  });

  test("slug がほかの記事と重なっていたら、slug の欄の誤りを返す", () => {
    expect(toUpdateProblems({ _tag: "SlugTaken" })).toEqual({
      slug: "articles.editor.problem.slugTaken",
    });
  });

  test("欄の誤りで止まったのでなければ、何も返さない", () => {
    expect(
      toUpdateProblems({ _tag: "Saved", updatedAt: "2026-12-08T00:00:00Z" }),
    ).toBeUndefined();
    expect(toUpdateProblems({ _tag: "Stale" })).toBeUndefined();
    expect(toUpdateProblems({ _tag: "Skipped" })).toBeUndefined();
  });
});
