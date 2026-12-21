import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useSaveDraftUnpublished } from "../use-save-draft-unpublished";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  loadArticles,
  loadDrafts,
} from "@/features/articles/queries/articles-query";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const useDraftsHarness = (id: string, title: string) => {
  const { api } = useAppContext();

  const drafts = useApiQuery({
    key: DRAFTS_QUERY_KEY,
    load: () => loadDrafts(api),
  });

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  const saving = useSaveDraftUnpublished({ id, title });

  return { drafts, articles, saving };
};

const setUp = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { app, wrapper: withAppProviders(app) };
};

describe("useSaveDraftUnpublished", () => {
  test("保存に成功したら、下書きのキャッシュから対象だけを外して残りの参照を保ち、記事の一覧を取り直す", async () => {
    const server = createArticleRoutes({
      articles: [
        { title: "First", datetime: "2026-12-03T01:00:00Z" },
        { title: "Target", datetime: "2026-12-02T01:00:00Z" },
        { title: "Last", datetime: "2026-12-01T01:00:00Z" },
      ],
    });

    const { app, wrapper } = await setUp(server.routes);

    const { result, rerender } = renderHook(
      ({ id, title }) => useDraftsHarness(id, title),
      { initialProps: { id: "", title: "" }, wrapper },
    );

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");
      expect(result.current.articles._tag).toBe("Loaded");
    });

    if (result.current.drafts._tag !== "Loaded") {
      throw new Error("下書きの読み込みが完了していません");
    }

    const [first, target, last] = result.current.drafts.data.drafts;

    if (first === undefined || target === undefined || last === undefined) {
      throw new Error("下書きの初期データが必要です");
    }

    rerender({ id: target.id, title: target.title ?? "" });

    act(() => {
      result.current.saving.save();
    });

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");

      if (result.current.drafts._tag === "Loaded") {
        expect(result.current.drafts.data.drafts.map(({ id }) => id)).toEqual([
          first.id,
          last.id,
        ]);
      }
    });

    expect(result.current.drafts.data.drafts[0]).toBe(first);
    expect(result.current.drafts.data.drafts[1]).toBe(last);
    expect(
      app.calls.filter((path) => path === "admin/articles/drafts"),
    ).toHaveLength(1);
    expect(
      app.calls.filter((path) => path === "admin/articles/list"),
    ).toHaveLength(2);
  });

  test("もう無い下書きのときは、下書きの一覧だけを取り直す", async () => {
    const server = createArticleRoutes({
      articles: [{ title: "Target", datetime: "2026-12-02T01:00:00Z" }],
    });

    const { app, wrapper } = await setUp({
      ...server.routes,
      "admin/articles/unpublish": () => ({ error: "NOT_FOUND" }),
    });

    const { result } = renderHook(
      () => useDraftsHarness("019c0000-0000-7000-8000-0000000000ff", "Target"),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");
      expect(result.current.articles._tag).toBe("Loaded");
    });

    act(() => {
      result.current.saving.save();
    });

    await waitFor(() => {
      expect(
        app.calls.filter((path) => path === "admin/articles/drafts"),
      ).toHaveLength(2);
    });
    expect(
      app.calls.filter((path) => path === "admin/articles/list"),
    ).toHaveLength(1);
  });

  test("保存に失敗したら、下書きと記事の両方の一覧を取り直す", async () => {
    const server = createArticleRoutes({
      articles: [{ title: "Target", datetime: "2026-12-02T01:00:00Z" }],
    });

    const { app, wrapper } = await setUp({
      ...server.routes,
      "admin/articles/unpublish": () => failedReply(),
    });

    const { result, rerender } = renderHook(
      ({ id, title }) => useDraftsHarness(id, title),
      { initialProps: { id: "", title: "" }, wrapper },
    );

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");
      expect(result.current.articles._tag).toBe("Loaded");
    });

    if (result.current.drafts._tag !== "Loaded") {
      throw new Error("下書きの読み込みが完了していません");
    }

    const [target] = result.current.drafts.data.drafts;

    if (target === undefined) throw new Error("下書きの初期データが必要です");

    rerender({ id: target.id, title: target.title ?? "" });

    act(() => {
      result.current.saving.save();
    });

    await waitFor(() => {
      expect(
        app.calls.filter((path) => path === "admin/articles/drafts"),
      ).toHaveLength(2);
      expect(
        app.calls.filter((path) => path === "admin/articles/list"),
      ).toHaveLength(2);
    });
  });
});
