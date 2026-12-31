import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useSaveDraftUnpublished } from "../use-save-draft-unpublished";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";
import { loadAllArticles } from "@/queries/articles-query";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const useDraftsHarness = (id: string, title: string) => {
  const { api } = useAppContext();

  const lists = useApiQuery({
    key: ALL_ARTICLES_KEY,
    load: () => loadAllArticles(api),
  });

  const saving = useSaveDraftUnpublished({ id, title });

  return { lists, saving };
};

const setUp = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { app, wrapper: withAppProviders(app) };
};

describe("useSaveDraftUnpublished", () => {
  test("保存に成功したら、取り直さずに対象を下書きから記事に移し、残りの下書きの参照を保つ", async () => {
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
      expect(result.current.lists._tag).toBe("Loaded");
    });

    if (result.current.lists._tag !== "Loaded") {
      throw new Error("下書きの読み込みが完了していません");
    }

    const [first, target, last] = result.current.lists.data.drafts;

    if (first === undefined || target === undefined || last === undefined) {
      throw new Error("下書きの初期データが必要です");
    }

    rerender({ id: target.id, title: target.title ?? "" });

    act(() => {
      result.current.saving.save();
    });

    await waitFor(() => {
      expect(result.current.lists._tag).toBe("Loaded");

      if (result.current.lists._tag === "Loaded") {
        expect(result.current.lists.data.drafts.map(({ id }) => id)).toEqual([
          first.id,
          last.id,
        ]);
      }
    });
    expect(result.current.lists.data.articles).toMatchObject([
      { id: target.id, status: "unpublished", cover: target.cover },
    ]);

    expect(result.current.lists.data.drafts[0]).toBe(first);
    expect(result.current.lists.data.drafts[1]).toBe(last);
    expect(
      app.calls.filter((path) => path === "admin/articles/list"),
    ).toHaveLength(1);
  });

  test("もう無い下書きのときは、一覧を取り直す", async () => {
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
      expect(result.current.lists._tag).toBe("Loaded");
    });

    act(() => {
      result.current.saving.save();
    });

    await waitFor(() => {
      expect(
        app.calls.filter((path) => path === "admin/articles/list"),
      ).toHaveLength(2);
    });
  });

  test("保存に失敗したら、一覧を取り直す", async () => {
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
      expect(result.current.lists._tag).toBe("Loaded");
    });

    if (result.current.lists._tag !== "Loaded") {
      throw new Error("下書きの読み込みが完了していません");
    }

    const [target] = result.current.lists.data.drafts;

    if (target === undefined) throw new Error("下書きの初期データが必要です");

    rerender({ id: target.id, title: target.title ?? "" });

    act(() => {
      result.current.saving.save();
    });

    await waitFor(() => {
      expect(
        app.calls.filter((path) => path === "admin/articles/list"),
      ).toHaveLength(2);
    });
  });
});
