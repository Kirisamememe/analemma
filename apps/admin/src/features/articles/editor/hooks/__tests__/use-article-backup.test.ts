import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useArticleBackup } from "../use-article-backup";

import {
  ARTICLE_BACKUPS,
  type ArticleBackup,
} from "@/features/articles/saving/article-backup";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const ID = "019c0000-0000-7000-8000-000000000001";

const BACKUP: ArticleBackup = {
  id: ID,
  updatedAt: "2026-12-05T01:00:00.000Z",
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-05T10:00:00+09:00",
  coverImageId: null,
  summary: null,
  body: "# 冬の朝\n\n公開した後の書きかけ",
};

const setUp = async (backup?: ArticleBackup) => {
  const app = createTestApp({
    path: "/",
    routes: createArticleRoutes({ articles: [] }).routes,
  });

  if (backup !== undefined) {
    await app.router.options.context.localDatabase
      .table(ARTICLE_BACKUPS)
      .save(backup.id, { value: backup, seen: null });
  }

  await app.router.load();

  return renderHook(() => useArticleBackup(ID), {
    wrapper: withAppProviders(app),
  });
};

describe("useArticleBackup", () => {
  test("読み終えるまでは何も返さず、読み終えたら、ブラウザに残した書きかけと、残した日時を返す", async () => {
    const { result } = await setUp(BACKUP);

    expect(result.current).toBeUndefined();

    await waitFor(() => {
      expect(result.current).toMatchObject({ _tag: "Found", value: BACKUP });
    });
  });

  test("書きかけが無ければ、無いことを返す", async () => {
    const { result } = await setUp();

    await waitFor(() => {
      expect(result.current).toEqual({ _tag: "Missing" });
    });
  });
});
