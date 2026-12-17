import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { z } from "zod";

import { useDeleteArticle } from "../use-delete-article";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
  loadArticles,
  loadDrafts,
} from "@/features/articles/queries/articles-query";
import { openLocalDatabase } from "@/local-store/local-database";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

type Target = {
  /** 削除する記事か下書きの ID。 */
  id: string;
  /** 載っている一覧。 */
  list: "articles" | "drafts";
};

const useHarness = ({ id, list }: Target) => {
  const { api } = useAppContext();

  const drafts = useApiQuery({
    key: DRAFTS_QUERY_KEY,
    load: () => loadDrafts(api),
  });

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  const deleting = useDeleteArticle({ id, title: "Target", list });

  return {
    drafts: drafts._tag === "Loaded" ? drafts.data.drafts : undefined,
    articles: articles._tag === "Loaded" ? articles.data.articles : undefined,
    deleting,
  };
};

const createServer = () =>
  createArticleRoutes({
    articles: [
      { title: "First", datetime: "2026-12-03T01:00:00Z", status: "published" },
      {
        title: "Target",
        datetime: "2026-12-02T01:00:00Z",
        status: "published",
      },
      { title: "Draft", datetime: "2026-12-02T01:00:00Z" },
      { title: "Other draft", datetime: "2026-12-01T01:00:00Z" },
    ],
  });

const setUp = async (routes: FakeRoutes) => {
  const localDatabase = openLocalDatabase({
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  });

  const app = createTestApp({ path: "/", routes, localDatabase });
  await app.router.load();

  const view = renderHook((target: Target) => useHarness(target), {
    initialProps: { id: "", list: "articles" },
    wrapper: withAppProviders(app),
  });

  await waitFor(() => {
    expect(view.result.current.drafts).toBeDefined();
    expect(view.result.current.articles).toBeDefined();
  });

  const remove = (target: Target) => {
    view.rerender(target);
    act(() => {
      view.result.current.deleting.confirm();
    });
    act(() => {
      view.result.current.deleting.remove();
    });
  };

  return {
    calls: app.calls,
    backups: localDatabase.table({
      name: "articleBackups",
      schema: z.object({ id: z.string() }),
    }),
    result: view.result,
    remove,
  };
};

const listCalls = (calls: readonly string[]) =>
  calls.filter((path) => /list|drafts/v.test(path)).toSorted();

describe("useDeleteArticle", () => {
  test("記事を削除したら、取り直さずに記事の一覧のキャッシュから対象だけを外し、残りの参照を保つ", async () => {
    const { calls, result, remove } = await setUp(createServer().routes);
    const [first, target] = result.current.articles ?? [];

    remove({ id: target?.id ?? "", list: "articles" });

    await waitFor(() => {
      expect(result.current.articles).toHaveLength(1);
    });

    expect(result.current.articles?.[0]).toBe(first);
    expect(listCalls(calls)).toEqual([
      "admin/articles/drafts",
      "admin/articles/list",
    ]);
  });

  test("下書きを削除したら、取り直さずに下書きのキャッシュから対象だけを外し、残りの参照を保つ", async () => {
    const { calls, result, remove } = await setUp(createServer().routes);
    const [target, other] = result.current.drafts ?? [];

    remove({ id: target?.id ?? "", list: "drafts" });

    await waitFor(() => {
      expect(result.current.drafts).toHaveLength(1);
    });

    expect(result.current.drafts?.[0]).toBe(other);
    expect(listCalls(calls)).toEqual([
      "admin/articles/drafts",
      "admin/articles/list",
    ]);
  });

  test("確かめを開く前や、閉じた後に届いた削除は送らない", async () => {
    const { calls, result } = await setUp(createServer().routes);

    act(() => {
      result.current.deleting.remove();
    });
    act(() => {
      result.current.deleting.confirm();
    });
    act(() => {
      result.current.deleting.cancel();
    });
    act(() => {
      result.current.deleting.remove();
    });

    expect(calls).not.toContain("admin/articles/delete");
  });

  test("削除したら、ブラウザに残したその記事の書きかけも消す", async () => {
    const { backups, result, remove } = await setUp(createServer().routes);
    const [other, target] = result.current.articles ?? [];
    const id = target?.id ?? "";
    const otherId = other?.id ?? "";

    await backups.save(id, { value: { id }, seen: null });
    await backups.save(otherId, { value: { id: otherId }, seen: null });
    remove({ id, list: "articles" });

    await waitFor(() => {
      expect(result.current.articles).toHaveLength(1);
    });

    expect(await backups.load(id)).toEqual({ _tag: "Missing" });
    expect(await backups.load(otherId)).toMatchObject({ _tag: "Found" });
  });

  test("もう無い記事のときは、確かめを閉じ、載っている一覧だけを取り直す", async () => {
    const { routes } = createServer();
    const { calls, result, remove } = await setUp(routes);
    const id = result.current.articles?.[1]?.id ?? "";

    routes["admin/articles/delete"]({ id });
    remove({ id, list: "articles" });

    await waitFor(() => {
      expect(result.current.articles).toHaveLength(1);
    });

    expect(result.current.deleting.isConfirming).toBe(false);
    expect(listCalls(calls)).toEqual([
      "admin/articles/drafts",
      "admin/articles/list",
      "admin/articles/list",
    ]);
  });
});
