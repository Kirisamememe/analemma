import { describe, expect, test } from "bun:test";

import { updateArticle } from "../update-article";

import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";

const CONTENT = {
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-08T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "# 冬の朝\n\n書き直した",
};

const setUp = async (routes = createRoutes()) => {
  const { api, calls } = createFakeApi(routes);
  const { articles } = await api.admin.articles.list({});
  const [other, target] = articles;

  return {
    api,
    updates: () => calls.filter((path) => path === "admin/articles/update"),
    other,
    base: { id: target?.id ?? "", baseUpdatedAt: target?.updatedAt ?? "" },
  };
};

const createRoutes = () =>
  createArticleRoutes({
    articles: [
      {
        title: "公開中",
        datetime: "2026-12-01T00:00:00Z",
        status: "published",
        body: "公開した本文",
      },
      {
        title: "ほかの記事",
        datetime: "2026-12-02T00:00:00Z",
        status: "unpublished",
      },
    ],
  }).routes;

describe("公開中・非公開の記事の書き換え", () => {
  test("記事の内容を書き換え、書き換えた後の最終更新日時を返す", async () => {
    const { api, base } = await setUp();

    const result = await updateArticle(api, { ...base, ...CONTENT });
    const saved = await api.admin.articles.get({ id: base.id });

    expect(saved).toMatchObject({ ...CONTENT, status: "published" });
    expect(result).toEqual({ _tag: "Saved", updatedAt: saved.updatedAt });
  });

  test("slug・タイトル・日時が足りないか書式に合わなければ、server に送らずに、その欄の名前を返す", async () => {
    const { api, base, updates } = await setUp();

    expect(
      await updateArticle(api, {
        ...base,
        ...CONTENT,
        slug: "Bad_Slug",
        title: null,
        datetime: null,
      }),
    ).toEqual({ _tag: "Incomplete", fields: ["slug", "title", "datetime"] });
    expect(updates()).toEqual([]);
  });

  test("server が足りない欄の名前を返したら、その名前を返す", async () => {
    const routes = createRoutes();

    const { api, base } = await setUp({
      ...routes,
      "admin/articles/update": () => ({
        error: "INCOMPLETE_ARTICLE",
        data: { fields: ["datetime"] },
      }),
    });

    expect(await updateArticle(api, { ...base, ...CONTENT })).toEqual({
      _tag: "Incomplete",
      fields: ["datetime"],
    });
  });

  test("slug がほかの公開中・非公開の記事と重複していたら書き換えず、SlugTaken を返す", async () => {
    const { api, base, other } = await setUp();

    expect(
      await updateArticle(api, {
        ...base,
        ...CONTENT,
        slug: other?.slug ?? "",
      }),
    ).toEqual({ _tag: "SlugTaken" });
    expect(await api.admin.articles.get({ id: base.id })).toMatchObject({
      body: "公開した本文",
    });
  });

  test("元にした後に書き換わった記事は書き換えず、Stale を返す", async () => {
    const { api, base } = await setUp();

    const written = await api.admin.articles.update({
      ...base,
      ...CONTENT,
      body: "ほかのタブで書いた",
    });

    expect(await updateArticle(api, { ...base, ...CONTENT })).toEqual({
      _tag: "Stale",
    });
    expect(await api.admin.articles.get({ id: base.id })).toEqual(written);
  });

  test("server のエラーは、そのまま throw する", async () => {
    const routes = createRoutes();

    const { api, base } = await setUp({
      ...routes,
      "admin/articles/update": failedReply,
    });

    expect(updateArticle(api, { ...base, ...CONTENT })).rejects.toThrow();
  });
});
