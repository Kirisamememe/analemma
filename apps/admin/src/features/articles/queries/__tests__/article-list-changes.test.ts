import { expect, test } from "bun:test";

import { moveDraftToArticles } from "../article-list-changes";

import { loadAllArticles } from "@/queries/articles-query";
import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const COVER = {
  id: "019b0000-0000-7000-8000-0000000000c1",
  deliveryImages: [],
};

const setUp = (datetime: string) =>
  createFakeApi(
    createArticleRoutes({
      articles: [
        { title: "Old", datetime: "2026-01-01T00:00:00Z", status: "published" },
        { title: "Draft", datetime, cover: COVER },
        { title: "New", datetime: "2026-03-01T00:00:00Z", status: "published" },
      ],
    }).routes,
  ).api;

test.each([
  ["いちばん新しい", "2026-04-01T00:00:00Z"],
  ["同じ日時の記事がある", "2026-03-01T09:00:00+09:00"],
  ["間に入る", "2026-02-01T00:00:00Z"],
  ["いちばん古い", "2025-01-01T00:00:00Z"],
])(
  "下書きを記事に移した一覧は、取り直した一覧と同じになる(%s)",
  async (_, datetime) => {
    const api = setUp(datetime);
    const before = await loadAllArticles(api);
    const id = before.drafts[0]?.id ?? "";
    const article = await api.admin.articles.unpublish({ id });

    expect(moveDraftToArticles(article)(before)).toEqual(
      await loadAllArticles(api),
    );
  },
);

test("一覧に無い下書きは、足さない", async () => {
  const api = setUp("2026-02-01T00:00:00Z");
  const { drafts, articles } = await loadAllArticles(api);
  const id = drafts[0]?.id ?? "";
  const article = await api.admin.articles.unpublish({ id });
  const lists = { articles, drafts: [] };

  expect(moveDraftToArticles(article)(lists)).toBe(lists);
});
