import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useToggleArticlePublication } from "../use-toggle-article-publication";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { loadArticles } from "@/features/articles/queries/articles-query";
import { ARTICLES_QUERY_KEY } from "@/queries/article-list-keys";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";
import { sampleImage } from "@/testing/sample-images";

afterEach(cleanup);

const MISSING_ID = "019c0000-0000-7000-8000-0000000000ff";

const COVER = {
  id: "019c0000-0000-7000-8000-000000000101",
  deliveryImages: sampleImage("snow-path"),
};

type HarnessProps = {
  /** 対象の記事 ID。 */
  readonly id: string;
  /** 対象の記事タイトル。 */
  readonly title: string;
  /** 現在の公開状態。 */
  readonly published: boolean;
};

const useArticlesHarness = ({ id, title, published }: HarnessProps) => {
  const { api } = useAppContext();

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  const publication = useToggleArticlePublication({ id, title, published });

  return { articles, publication };
};

const setUp = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { app, wrapper: withAppProviders(app) };
};

describe("useToggleArticlePublication", () => {
  test("公開状態の切り替えに成功したら、対象の記事だけを差し替えてほかの参照を保つ", async () => {
    const server = createArticleRoutes({
      articles: [
        {
          title: "First",
          datetime: "2026-12-03T01:00:00Z",
          status: "published",
        },
        {
          title: "Target",
          datetime: "2026-12-02T01:00:00Z",
          status: "unpublished",
          publishedAt: null,
          cover: COVER,
        },
        {
          title: "Last",
          datetime: "2026-12-01T01:00:00Z",
          status: "published",
        },
      ],
    });

    const { app, wrapper } = await setUp(server.routes);

    const { result, rerender } = renderHook(
      (props: HarnessProps) => useArticlesHarness(props),
      { initialProps: { id: "", title: "", published: false }, wrapper },
    );

    await waitFor(() => {
      expect(result.current.articles._tag).toBe("Loaded");
    });

    if (result.current.articles._tag !== "Loaded") {
      throw new Error("記事の読み込みが完了していません");
    }

    const [first, target, last] = result.current.articles.data.articles;

    if (first === undefined || target === undefined || last === undefined) {
      throw new Error("記事の初期データが必要です");
    }

    rerender({ id: target.id, title: target.title, published: false });

    act(() => {
      result.current.publication.toggle();
    });

    await waitFor(() => {
      expect(result.current.articles._tag).toBe("Loaded");

      if (result.current.articles._tag === "Loaded") {
        expect(result.current.articles.data.articles[1]?.status).toBe(
          "published",
        );
      }
    });

    expect(result.current.articles.data.articles[0]).toBe(first);
    expect(result.current.articles.data.articles[2]).toBe(last);
    expect(result.current.articles.data.articles[1]?.cover).toEqual(COVER);
    expect(
      result.current.articles.data.articles[1]?.publishedAt,
    ).not.toBeNull();
    expect(
      app.calls.filter((path) => path === "admin/articles/list"),
    ).toHaveLength(1);
  });

  test("もう無い記事のときは、一覧を取り直す", async () => {
    const server = createArticleRoutes({
      articles: [
        {
          title: "Target",
          datetime: "2026-12-02T01:00:00Z",
          status: "unpublished",
        },
      ],
    });

    const { app, wrapper } = await setUp({
      ...server.routes,
      "admin/articles/publish": () => ({ error: "NOT_FOUND" }),
    });

    const { result } = renderHook(
      () =>
        useArticlesHarness({
          id: MISSING_ID,
          title: "Target",
          published: false,
        }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.articles._tag).toBe("Loaded");
    });

    act(() => {
      result.current.publication.toggle();
    });

    await waitFor(() => {
      expect(
        app.calls.filter((path) => path === "admin/articles/list"),
      ).toHaveLength(2);
    });
  });

  test("切り替えに失敗したら、一覧を取り直す", async () => {
    const server = createArticleRoutes({
      articles: [
        {
          title: "Target",
          datetime: "2026-12-02T01:00:00Z",
          status: "published",
        },
      ],
    });

    const { app, wrapper } = await setUp({
      ...server.routes,
      "admin/articles/unpublish": () => failedReply(),
    });

    const { result, rerender } = renderHook(
      (props: HarnessProps) => useArticlesHarness(props),
      { initialProps: { id: "", title: "", published: true }, wrapper },
    );

    await waitFor(() => {
      expect(result.current.articles._tag).toBe("Loaded");
    });

    if (result.current.articles._tag !== "Loaded") {
      throw new Error("記事の読み込みが完了していません");
    }

    const [target] = result.current.articles.data.articles;

    if (target === undefined) throw new Error("記事の初期データが必要です");

    rerender({ id: target.id, title: target.title, published: true });

    act(() => {
      result.current.publication.toggle();
    });

    await waitFor(() => {
      expect(
        app.calls.filter((path) => path === "admin/articles/list"),
      ).toHaveLength(2);
    });
  });
});
