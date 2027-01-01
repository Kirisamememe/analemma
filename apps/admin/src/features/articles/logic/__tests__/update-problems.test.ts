import { describe, expect, test } from "bun:test";

import { toUpdateProblems } from "../update-problems";

describe("「更新」で止まった欄のエラー", () => {
  test("足りないか書式に合わない欄ごとに、その欄のエラーを返す", () => {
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

  test("slug がほかの記事と重複していたら、slug の欄のエラーを返す", () => {
    expect(toUpdateProblems({ _tag: "SlugTaken" })).toEqual({
      slug: "articles.editor.problem.slugTaken",
    });
  });

  test("欄のエラーで止まったのでなければ、何も返さない", () => {
    expect(
      toUpdateProblems({ _tag: "Saved", updatedAt: "2026-12-08T00:00:00Z" }),
    ).toBeUndefined();
    expect(toUpdateProblems({ _tag: "Stale" })).toBeUndefined();
    expect(toUpdateProblems({ _tag: "Skipped" })).toBeUndefined();
  });
});
