import { expect, test } from "bun:test";

import { articleQueryKey, loadArticle } from "../article-query";

import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const { routes } = createArticleRoutes({
  articles: [
    {
      title: "冬の朝",
      datetime: "2026-12-08T00:00:00Z",
      body: "# 冬の朝\n\n外に出た。",
    },
  ],
});

test("本文を含む記事を server から読む", async () => {
  const { api, calls } = createFakeApi(routes);
  const { drafts } = await api.admin.articles.drafts();
  const [draft] = drafts;

  if (draft === undefined) throw new Error("下書きがありません");

  const article = await loadArticle(api, draft.id);

  expect(article).toMatchObject({
    _tag: "Succeeded",
    data: { id: draft.id, title: "冬の朝", body: "# 冬の朝\n\n外に出た。" },
  });
  expect(calls).toEqual(["admin/articles/drafts", "admin/articles/get"]);
});

test("消えた記事は、NOT_FOUND の結果にする", async () => {
  const { api } = createFakeApi(routes);

  const result = await loadArticle(api, "019a0000-0000-7000-8000-00000000ffff");

  expect(result).toMatchObject({ _tag: "Failed", code: "NOT_FOUND" });
});

test("記事ごとに別の query のキーにする", () => {
  expect(articleQueryKey("a")).not.toEqual(articleQueryKey("b"));
  expect(articleQueryKey("a")).toEqual(articleQueryKey("a"));
});
