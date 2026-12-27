import { expect, test } from "bun:test";

import { loadAllArticles, loadListedArticles } from "../articles-query";

import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const { routes } = createArticleRoutes({
  articles: [
    {
      title: "Published",
      datetime: "2026-06-01T12:00:00Z",
      status: "published",
    },
    { title: "Draft", datetime: "2026-05-01T12:00:00Z" },
  ],
});

test("公開中・非公開の記事と下書きの一覧を、1回で server から読む", async () => {
  const { api, calls } = createFakeApi(routes);
  const { articles, drafts } = await loadAllArticles(api);

  expect(articles.map(({ title }) => title)).toEqual(["Published"]);
  expect(drafts.map(({ title }) => title)).toEqual(["Draft"]);
  expect(calls).toEqual(["admin/articles/list"]);
});

test("下書きを使わない画面では、下書きを除いて読む", async () => {
  const { api } = createFakeApi(routes);
  const { articles, drafts } = await loadListedArticles(api);

  expect(articles.map(({ title }) => title)).toEqual(["Published"]);
  expect(drafts).toEqual([]);
});
