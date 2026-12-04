import { describe, expect, test } from "bun:test";

import { createNewArticle } from "../create-new-article";

import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const NOW = new Date(2026, 11, 5, 1, 18);

const suffixes = (...values: readonly string[]) => {
  const queue = [...values];

  return () => queue.shift() ?? "ffffffff";
};

const setUp = () => {
  const server = createArticleRoutes({
    articles: [{ title: "Existing", datetime: "2026-12-01T01:00:00Z" }],
  });

  return createFakeApi(server.routes);
};

const createCalls = (calls: readonly string[]) =>
  calls.filter((path) => path === "admin/articles/create");

describe("createNewArticle", () => {
  test("初期値で下書きを1件作り、作った記事を返す", async () => {
    const { api, calls } = setUp();

    const result = await createNewArticle(api, {
      now: NOW,
      title: "新規記事",
      suffix: suffixes("0a1b2c3d"),
    });

    expect(result._tag).toBe("Created");

    if (result._tag === "Created") {
      expect(result.article).toMatchObject({
        title: "新規記事",
        slug: "20261205-0a1b2c3d",
        status: "draft",
        body: "# 新規記事\n",
      });
    }

    expect(createCalls(calls)).toHaveLength(1);

    const { drafts } = await api.admin.articles.drafts();

    expect(drafts.map(({ title }) => title)).toContain("新規記事");
  });

  test("slug が重なったら、乱数を作り直して作る", async () => {
    const { api, calls } = setUp();

    await createNewArticle(api, {
      now: NOW,
      title: "新規記事",
      suffix: suffixes("0a1b2c3d"),
    });

    const result = await createNewArticle(api, {
      now: NOW,
      title: "新規記事",
      suffix: suffixes("0a1b2c3d", "11223344"),
    });

    expect(result._tag).toBe("Created");

    if (result._tag === "Created") {
      expect(result.article.slug).toBe("20261205-11223344");
    }

    expect(createCalls(calls)).toHaveLength(3);
  });

  test("作り直しても重なったら、SlugTaken を返して再試行を止める", async () => {
    const { api, calls } = setUp();

    await createNewArticle(api, {
      now: NOW,
      title: "新規記事",
      suffix: suffixes("0a1b2c3d"),
    });

    const result = await createNewArticle(api, {
      now: NOW,
      title: "新規記事",
      suffix: suffixes("0a1b2c3d", "0a1b2c3d", "0a1b2c3d"),
    });

    expect(result._tag).toBe("SlugTaken");
    expect(createCalls(calls)).toHaveLength(3);
  });
});
