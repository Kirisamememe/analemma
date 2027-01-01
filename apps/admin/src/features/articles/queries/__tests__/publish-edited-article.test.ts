import { expect, test } from "bun:test";

import { publishEditedArticle } from "../publish-edited-article";

import { createTestApp } from "@/testing/create-test-app";
import {
  type FakeArticleSeed,
  createArticleRoutes,
} from "@/testing/fake-routes/create-article-routes";

const setUp = async (seed: FakeArticleSeed) => {
  const { routes } = createArticleRoutes({ articles: [seed] });
  const app = createTestApp({ path: "/", routes });
  const { api } = app.router.options.context;
  const { drafts } = await api.admin.articles.list({});

  return { api, id: drafts[0]?.id ?? "" };
};

test("下書きを公開し、足りない欄があれば、公開せずにその欄の名前を返す", async () => {
  const ready = await setUp({
    title: "冬の朝",
    datetime: "2026-12-01T00:00:00Z",
  });

  expect(await publishEditedArticle(ready.api, ready.id)).toEqual({
    _tag: "Published",
  });

  const blank = await setUp({ title: null, datetime: "2026-12-01T00:00:00Z" });

  expect(await publishEditedArticle(blank.api, blank.id)).toEqual({
    _tag: "Incomplete",
    fields: ["title"],
  });
});

test("もう無い記事なら、無いことを返す", async () => {
  const { api } = await setUp({
    title: "冬の朝",
    datetime: "2026-12-01T00:00:00Z",
  });

  expect(
    await publishEditedArticle(api, "019c0000-0000-7000-8000-0000000000ff"),
  ).toEqual({ _tag: "NotFound" });
});
