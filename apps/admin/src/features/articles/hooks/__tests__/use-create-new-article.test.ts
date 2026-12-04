import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useCreateNewArticle } from "../use-create-new-article";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  DRAFTS_QUERY_KEY,
  loadDrafts,
} from "@/features/articles/queries/articles-query";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const useHarness = () => {
  const { api } = useAppContext();

  const drafts = useApiQuery({
    key: DRAFTS_QUERY_KEY,
    load: () => loadDrafts(api),
  });

  return { drafts, creating: useCreateNewArticle() };
};

describe("useCreateNewArticle", () => {
  test("表示言語のデフォルトタイトルと日付つきの slug で下書きを作り、棚を取り直す", async () => {
    const server = createArticleRoutes({ articles: [] });
    const app = createTestApp({ path: "/", routes: server.routes });

    await app.router.load();

    const { result } = renderHook(useHarness, {
      wrapper: withAppProviders(app),
    });

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");
    });

    act(() => {
      result.current.creating.mutate();
    });

    await waitFor(() => {
      expect(result.current.creating.data?._tag).toBe("Created");
    });

    const created = result.current.creating.data;

    if (created?._tag !== "Created") {
      throw new Error("下書きを作れていません");
    }

    expect(created.article.title).toBe("新規記事");
    expect(created.article.slug).toMatch(/^\d{8}-[0-9a-f]{8}$/v);
    expect(created.article.body).toBe("# 新規記事\n");

    await waitFor(() => {
      if (result.current.drafts._tag === "Loaded") {
        expect(result.current.drafts.data.drafts.map(({ id }) => id)).toEqual([
          created.article.id,
        ]);
      }
    });
    expect(
      app.calls.filter((path) => path === "admin/articles/create"),
    ).toHaveLength(1);
  });
});
