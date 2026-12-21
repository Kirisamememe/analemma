import {
  act,
  cleanup,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useCreateNewArticle } from "../use-create-new-article";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { loadArticle } from "@/features/articles/queries/article-query";
import { loadDrafts } from "@/features/articles/queries/articles-query";
import { DRAFTS_QUERY_KEY } from "@/queries/article-list-keys";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const useHarness = (opened: string[]) => {
  const { api } = useAppContext();

  const drafts = useApiQuery({
    key: DRAFTS_QUERY_KEY,
    load: () => loadDrafts(api),
  });

  const creating = useCreateNewArticle({
    onCreated: (id) => {
      opened.push(id);
    },
  });

  return { api, drafts, creating };
};

const setUp = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  const opened: string[] = [];

  const harness = renderHook(() => useHarness(opened), {
    wrapper: withAppProviders(app),
  });

  await waitFor(() => {
    expect(harness.result.current.drafts._tag).toBe("Loaded");
  });

  act(() => {
    harness.result.current.creating.create();
  });

  return { app, opened, harness };
};

describe("useCreateNewArticle", () => {
  test("表示言語のデフォルトタイトルと日付つきの slug で下書きを作り、編集の画面を開いて、棚を取り直す", async () => {
    const server = createArticleRoutes({ articles: [] });
    const { app, opened, harness } = await setUp(server.routes);

    await waitFor(() => {
      expect(opened).toHaveLength(1);
    });

    const [id] = opened;

    if (id === undefined) throw new Error("編集の画面を開いていません");

    const loaded = await loadArticle(harness.result.current.api, id);

    if (loaded._tag !== "Succeeded") throw new Error("作った記事を読めません");

    const { status, title, slug, body } = loaded.data;

    expect({ status, title, body }).toEqual({
      status: "draft",
      title: "新規記事",
      body: "# 新規記事\n",
    });
    expect(slug).toMatch(/^\d{8}-[0-9a-f]{8}$/v);

    await waitFor(() => {
      const { drafts } = harness.result.current;

      expect(
        drafts._tag === "Loaded" && drafts.data.drafts.map((item) => item.id),
      ).toEqual([id]);
    });
    expect(
      app.calls.filter((path) => path === "admin/articles/create"),
    ).toHaveLength(1);
  });

  test("作れなかったら、編集の画面を開かずに失敗を知らせ、もう一度押すと知らせを閉じる", async () => {
    const server = createArticleRoutes({ articles: [] });
    const attempts = { count: 0 };

    const { opened, harness } = await setUp({
      ...server.routes,
      "admin/articles/create": () => {
        attempts.count += 1;

        return attempts.count === 1
          ? failedReply()
          : pendingReply<FakeReply<"admin/articles/create">>();
      },
    });

    const failure = "記事を作れませんでした。もう一度試してください。";

    await screen.findByText(failure);
    expect(harness.result.current.creating.isPending).toBe(false);
    expect(opened).toEqual([]);

    act(() => {
      harness.result.current.creating.create();
    });

    await waitFor(() => {
      expect(screen.queryByText(failure)).toBeNull();
    });
    expect(attempts.count).toBe(2);
  });
});
