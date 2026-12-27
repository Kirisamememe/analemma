import { describe, expect, test } from "bun:test";

import {
  deleteArticle,
  publishArticle,
  unpublishArticle,
} from "../article-actions";

import { loadArticles, loadDrafts } from "@/queries/articles-query";
import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const MISSING_ID = "019c0000-0000-7000-8000-0000000000ff";

const setUp = () => {
  const { routes } = createArticleRoutes({
    articles: [
      {
        title: "Winter",
        datetime: "2026-12-21T12:00:00Z",
        status: "unpublished",
      },
      { title: "Draft", datetime: "2026-11-01T12:00:00Z" },
    ],
  });

  return createFakeApi(routes);
};

const statuses = async (api: ReturnType<typeof setUp>["api"]) => {
  const [{ articles }, { drafts }] = await Promise.all([
    loadArticles(api),
    loadDrafts(api),
  ]);

  return {
    articles: articles.map(({ title, status }) => [title, status]),
    drafts: drafts.map(({ title }) => title),
  };
};

describe("publishArticle", () => {
  test("記事を公開し、もう無い記事は NotFound にする", async () => {
    const { api } = setUp();
    const { articles } = await loadArticles(api);
    const id = articles[0]?.id ?? MISSING_ID;

    expect(await publishArticle(api, id)).toMatchObject({
      _tag: "Published",
      article: { id, status: "published" },
    });
    expect(await statuses(api)).toEqual({
      articles: [["Winter", "published"]],
      drafts: ["Draft"],
    });
    expect(await publishArticle(api, MISSING_ID)).toEqual({
      _tag: "NotFound",
    });
  });
});

describe("unpublishArticle", () => {
  test("下書きを非公開の記事にし、もう無い記事は NotFound にする", async () => {
    const { api } = setUp();
    const { drafts } = await loadDrafts(api);
    const id = drafts[0]?.id ?? MISSING_ID;

    expect(await unpublishArticle(api, id)).toMatchObject({
      _tag: "Unpublished",
      article: { id, status: "unpublished" },
    });
    expect(await statuses(api)).toEqual({
      articles: [
        ["Winter", "unpublished"],
        ["Draft", "unpublished"],
      ],
      drafts: [],
    });
    expect(await unpublishArticle(api, MISSING_ID)).toEqual({
      _tag: "NotFound",
    });
  });
});

describe("deleteArticle", () => {
  test("記事と下書きを削除し、もう無い記事は NotFound にする", async () => {
    const { api } = setUp();
    const { articles } = await loadArticles(api);
    const { drafts } = await loadDrafts(api);

    expect(await deleteArticle(api, articles[0]?.id ?? MISSING_ID)).toEqual({
      _tag: "Deleted",
    });
    expect(await deleteArticle(api, drafts[0]?.id ?? MISSING_ID)).toEqual({
      _tag: "Deleted",
    });
    expect(await statuses(api)).toEqual({ articles: [], drafts: [] });
    expect(await deleteArticle(api, MISSING_ID)).toEqual({ _tag: "NotFound" });
  });
});
