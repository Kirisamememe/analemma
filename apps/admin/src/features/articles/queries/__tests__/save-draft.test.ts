import { describe, expect, test } from "bun:test";

import { saveDraft } from "../save-draft";

import { createFakeApi } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";

const CONTENT = {
  slug: null,
  title: "書きかけ",
  datetime: null,
  coverImageId: null,
  summary: null,
  body: "# 書きかけ\n\n続き",
};

const setUp = () =>
  createArticleRoutes({
    articles: [
      { title: "下書き", datetime: "2026-12-01T00:00:00Z" },
      {
        title: "公開中",
        datetime: "2026-12-02T00:00:00Z",
        status: "published",
        body: "公開した本文",
      },
    ],
  });

const idsOf = async (api: ReturnType<typeof createFakeApi>["api"]) => {
  const [{ drafts }, { articles }] = await Promise.all([
    api.admin.articles.drafts(),
    api.admin.articles.list(),
  ]);

  return { draftId: drafts[0]?.id ?? "", publishedId: articles[0]?.id ?? "" };
};

describe("下書きの server への保存", () => {
  test("下書きの内容を書き換え、保存した後の最終更新日時を返す", async () => {
    const { api } = createFakeApi(setUp().routes);
    const { draftId } = await idsOf(api);

    const result = await saveDraft(api, { id: draftId, ...CONTENT });
    const saved = await api.admin.articles.get({ id: draftId });

    expect(saved).toMatchObject(CONTENT);
    expect(result).toEqual({ _tag: "Saved", updatedAt: saved.updatedAt });
  });

  test("下書きでなくなった記事は書き換えず、NotDraft を返す", async () => {
    const { api } = createFakeApi(setUp().routes);
    const { publishedId } = await idsOf(api);

    expect(await saveDraft(api, { id: publishedId, ...CONTENT })).toEqual({
      _tag: "NotDraft",
    });
    expect(await api.admin.articles.get({ id: publishedId })).toMatchObject({
      body: "公開した本文",
    });
  });

  test("server の誤りは、投げずに Failed を返す", async () => {
    const { api } = createFakeApi({
      ...setUp().routes,
      "admin/articles/saveDraft": () => ({
        error: "INTERNAL_SERVER_ERROR",
        defined: false,
      }),
    });

    expect(await saveDraft(api, { id: "x", ...CONTENT })).toEqual({
      _tag: "Failed",
    });
  });

  test("セッションが切れていても、投げずに Failed を返す", async () => {
    const { api } = createFakeApi({
      ...setUp().routes,
      "admin/articles/saveDraft": () => ({ error: "UNAUTHORIZED" }),
    });

    expect(await saveDraft(api, { id: "x", ...CONTENT })).toEqual({
      _tag: "Failed",
    });
  });
});
