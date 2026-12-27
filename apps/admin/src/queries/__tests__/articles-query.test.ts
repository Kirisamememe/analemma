import { expect, test } from "bun:test";

import { loadArticles, loadDrafts } from "../articles-query";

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

test("公開中と非公開の記事の一覧を server から読む", async () => {
  const { api, calls } = createFakeApi(routes);
  const { articles } = await loadArticles(api);

  expect(articles.map(({ title }) => title)).toEqual(["Published"]);
  expect(calls).toEqual(["admin/articles/list"]);
});

test("下書きの一覧を server から読む", async () => {
  const { api, calls } = createFakeApi(routes);
  const { drafts } = await loadDrafts(api);

  expect(drafts.map(({ title }) => title)).toEqual(["Draft"]);
  expect(calls).toEqual(["admin/articles/drafts"]);
});
