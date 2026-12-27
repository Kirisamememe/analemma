import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { DRAFTS_QUERY_KEY } from "@/queries/article-list-keys";
import type { FakeRoutes } from "@/testing/create-fake-api";
import {
  type FakeArticleSeed,
  createArticleRoutes,
} from "@/testing/fake-routes/create-article-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const DRAFT: FakeArticleSeed = {
  title: "冬の朝",
  datetime: "2026-12-01T00:00:00Z",
  body: "# 冬の朝\n\n本文",
};

const PUBLISH = "admin/articles/publish";

/** 最初の記事のプレビューを、route を通して開く。 */
const setUp = async (
  seed: FakeArticleSeed,
  change: (routes: FakeRoutes) => FakeRoutes = () => ({}),
) => {
  const { routes } = createArticleRoutes({ articles: [seed] });

  const app = renderApp({
    path: "/articles/019c0000-0000-7000-8000-000000000001?preview=true",
    routes: { ...routes, ...change(routes) },
  });

  await screen.findByRole("link", { name: "編集に戻る" });

  return {
    ...app,
    publishButton: () => screen.getByRole("button", { name: "公開する" }),
    publishCount: () => app.calls.filter((path) => path === PUBLISH).length,
  };
};

describe("プレビューからの公開", () => {
  test.each(["draft", "unpublished"] as const)(
    "%s の記事を公開できたら、一覧へ移って知らせる",
    async (status) => {
      const { history, publishButton } = await setUp({ ...DRAFT, status });

      await userEvent.click(publishButton());
      await screen.findByText("「冬の朝」を公開しました。");

      await waitFor(() => {
        expect(history.location.pathname).toBe("/articles");
      });
    },
  );

  test("足りない記事情報があれば、公開できず、直すところを知らせ、戻ると、その欄に誤りと focus がある", async () => {
    const { publishButton, publishCount } = await setUp({
      ...DRAFT,
      title: null,
    });

    expect(publishButton().hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("タイトルを入力してください。")).toBeDefined();

    await userEvent.click(
      screen.getByRole("button", { name: "記事情報を直す" }),
    );

    const info = await screen.findByRole("dialog", { name: "記事情報" });

    const title = within(info).getByRole("textbox", { name: /タイトル/v });

    expect(
      within(info).getByText("タイトルを入力してください。"),
    ).toBeDefined();
    await waitFor(() => {
      expect(document.activeElement === title).toBe(true);
    });
    expect(publishCount()).toBe(0);
  });

  test("slug がほかの記事と重なっていたら、公開せずに、直すところを知らせる", async () => {
    const { history, publishButton } = await setUp(DRAFT, () => ({
      [PUBLISH]: () => ({ error: "SLUG_TAKEN" }),
    }));

    await userEvent.click(publishButton());

    await screen.findByText("この slug は、ほかの記事が使っています。");
    expect(history.location.search).toBe("?preview=true");
  });

  test("公開できなかったら、プレビューに留まって知らせ、残してある一覧も捨てる", async () => {
    const { history, queryClient, publishButton } = await setUp(DRAFT, () => ({
      [PUBLISH]: () => ({ error: "INTERNAL_SERVER_ERROR", defined: false }),
    }));

    queryClient.setQueryData(DRAFTS_QUERY_KEY, { drafts: [] });
    await userEvent.click(publishButton());

    await screen.findByText(/「冬の朝」の公開状態を変えられませんでした/v);
    expect(history.location.search).toBe("?preview=true");
    await waitFor(() => {
      expect(queryClient.getQueryData(DRAFTS_QUERY_KEY)).toBeUndefined();
    });
  });
});

test("公開中の記事のプレビューには「公開する」ではなく「更新」を出す", async () => {
  await setUp({ ...DRAFT, status: "published" });

  expect(screen.queryAllByRole("button", { name: "公開する" })).toHaveLength(0);
  expect(screen.getAllByRole("button", { name: "更新" })).not.toHaveLength(0);
});
