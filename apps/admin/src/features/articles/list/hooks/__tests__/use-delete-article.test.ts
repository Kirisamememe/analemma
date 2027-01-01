import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, mock, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { z } from "zod";

import { type ArticleDeletion, useDeleteArticle } from "../use-delete-article";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { openLocalDatabase } from "@/local-store/local-database";
import {
  ALL_ARTICLES_KEY,
  LISTED_ARTICLES_KEY,
} from "@/queries/article-list-keys";
import { loadAllArticles } from "@/queries/articles-query";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

type Target = Pick<ArticleDeletion, "id" | "status"> & {
  /** 確認の Dialog を開いているか。 */
  readonly isOpen?: boolean;
  /** 確認の Dialog を閉じる関数。 */
  readonly onClose?: () => void;
};

const noop = () => undefined;

const useHarness = ({ id, status, isOpen = true, onClose = noop }: Target) => {
  const { api } = useAppContext();

  const lists = useApiQuery({
    key: ALL_ARTICLES_KEY,
    load: () => loadAllArticles(api),
  });

  const deleting = useDeleteArticle({
    deletion: { id, title: "Target", status },
    isOpen,
    onClose,
  });

  return {
    drafts: lists._tag === "Loaded" ? lists.data.drafts : undefined,
    articles: lists._tag === "Loaded" ? lists.data.articles : undefined,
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
    initialProps: { id: "", status: "published" },
    wrapper: withAppProviders(app),
  });

  await waitFor(() => {
    expect(view.result.current.drafts).toBeDefined();
    expect(view.result.current.articles).toBeDefined();
  });

  const remove = (target: Target) => {
    view.rerender(target);
    act(() => {
      view.result.current.deleting.remove();
    });
  };

  return {
    calls: app.calls,
    queryClient: app.queryClient,
    backups: localDatabase.table({
      name: "articleBackups",
      schema: z.object({ id: z.string() }),
    }),
    result: view.result,
    remove,
  };
};

const listCalls = (calls: readonly string[]) =>
  calls.filter((path) => path === "admin/articles/list");

describe("useDeleteArticle", () => {
  test("記事を削除したら、取り直さずに記事の一覧のキャッシュから対象だけを外し、残りの参照を保つ", async () => {
    const { calls, result, remove } = await setUp(createServer().routes);
    const [first, target] = result.current.articles ?? [];

    remove({ id: target?.id ?? "", status: "published" });

    await waitFor(() => {
      expect(result.current.articles).toHaveLength(1);
    });

    expect(result.current.articles?.[0]).toBe(first);
    expect(listCalls(calls)).toEqual(["admin/articles/list"]);
  });

  test("記事を削除したら、下書きを除いた一覧のキャッシュからも外す", async () => {
    const { queryClient, result, remove } = await setUp(createServer().routes);
    const [first, target] = result.current.articles ?? [];
    const articles = [first, target];

    queryClient.setQueryData(LISTED_ARTICLES_KEY, { articles, drafts: [] });
    remove({ id: target?.id ?? "", status: "published" });

    await waitFor(() => {
      expect(result.current.articles).toHaveLength(1);
    });

    expect(queryClient.getQueryData(LISTED_ARTICLES_KEY)).toEqual({
      articles: [first],
      drafts: [],
    });
  });

  test("下書きを削除したら、取り直さずに下書きのキャッシュから対象だけを外し、残りの参照を保つ", async () => {
    const { calls, result, remove } = await setUp(createServer().routes);
    const [target, other] = result.current.drafts ?? [];

    remove({ id: target?.id ?? "", status: "draft" });

    await waitFor(() => {
      expect(result.current.drafts).toHaveLength(1);
    });

    expect(result.current.drafts?.[0]).toBe(other);
    expect(listCalls(calls)).toEqual(["admin/articles/list"]);
  });

  test("確認の Dialog を開いていない間に届いた削除は送らない", async () => {
    const { calls, remove } = await setUp(createServer().routes);

    remove({ id: "", status: "published", isOpen: false });

    expect(calls).not.toContain("admin/articles/delete");
  });

  test("削除したら、ブラウザに残したその記事の書きかけも消す", async () => {
    const { backups, result, remove } = await setUp(createServer().routes);
    const [other, target] = result.current.articles ?? [];
    const id = target?.id ?? "";
    const otherId = other?.id ?? "";

    await backups.save(id, { value: { id }, seen: null });
    await backups.save(otherId, { value: { id: otherId }, seen: null });
    remove({ id, status: "published" });

    await waitFor(() => {
      expect(result.current.articles).toHaveLength(1);
    });

    expect(await backups.load(id)).toEqual({ _tag: "Missing" });
    expect(await backups.load(otherId)).toMatchObject({ _tag: "Found" });
  });

  test("もう無い記事のときは、確認の Dialog を閉じ、一覧を取り直す", async () => {
    const { routes } = createServer();
    const { calls, result, remove } = await setUp(routes);
    const onClose = mock<() => void>();
    const id = result.current.articles?.[1]?.id ?? "";

    routes["admin/articles/delete"]({ id });
    remove({ id, status: "published", onClose });

    await waitFor(() => {
      expect(result.current.articles).toHaveLength(1);
    });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(listCalls(calls)).toEqual([
      "admin/articles/list",
      "admin/articles/list",
    ]);
  });
});
