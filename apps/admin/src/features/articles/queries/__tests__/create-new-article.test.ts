import { describe, expect, test } from "bun:test";

import { createNewArticle } from "../create-new-article";

import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const NOW = new Date(2026, 11, 5, 1, 18);

const setUp = () => {
  const server = createArticleRoutes({
    articles: [{ title: "Existing", datetime: "2026-12-01T01:00:00Z" }],
  });

  return createFakeApi(server.routes);
};

describe("createNewArticle", () => {
  test("初期値で下書きを1件作り、作った記事を返す", async () => {
    const { api, calls } = setUp();

    const article = await createNewArticle(api, {
      now: NOW,
      title: "新規記事",
      suffix: "0a1b2c3d",
    });

    expect(article).toMatchObject({
      title: "新規記事",
      slug: "20261205-0a1b2c3d",
      status: "draft",
      body: "# 新規記事\n",
    });

    expect(
      calls.filter((path) => path === "admin/articles/create"),
    ).toHaveLength(1);

    const { drafts } = await api.admin.articles.drafts();

    expect(drafts.map(({ title }) => title)).toContain("新規記事");
  });

  test("slug が重なっても作り直さず、ほかの失敗と同じに投げる", async () => {
    const { api, calls } = setUp();
    const options = { now: NOW, title: "新規記事", suffix: "0a1b2c3d" };

    await createNewArticle(api, options);

    const failure = await createNewArticle(api, options)
      .then(() => null)
      .catch((error: unknown) => error);

    expect(failure).toMatchObject({ code: "SLUG_TAKEN" });

    expect(
      calls.filter((path) => path === "admin/articles/create"),
    ).toHaveLength(2);
  });
});
