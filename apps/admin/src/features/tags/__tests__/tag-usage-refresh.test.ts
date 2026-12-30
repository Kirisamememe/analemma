import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { createTagRoutes } from "@/testing/fake-routes/create-tag-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { confirmSave } from "@/testing/forms/confirm-save";
import { submitByEnter } from "@/testing/forms/submit-by-enter";
import { WIDE_LAYOUT } from "@/testing/forms/wide-layout";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

beforeEach(() => {
  spyOn(displays, "useIsDisplayed").mockReturnValue(WIDE_LAYOUT);
});

afterEach(() => {
  cleanup();
  mock.restore();
});

const diary = { id: "019b0000-0000-7000-8000-000000000001", name: "手記" };

/** タグの画面で件数を見てから別の画面で変え、タグの応答を止めてタグの画面へ戻る操作を返す。 */
const visitTags = async (routes: FakeRoutes, shown: string) => {
  let gate: Promise<undefined> | undefined;
  const loadTags = routes["admin/tags/list"];

  if (loadTags === undefined) throw new Error("タグの一覧の応答が要ります");

  const { history, queryClient } = renderApp({
    path: "/tags",
    routes: {
      ...routes,
      "admin/tags/list": async (input) => {
        await gate;

        return loadTags(input);
      },
    },
  });

  await screen.findByText(shown);

  const settle = () =>
    waitFor(() => {
      expect(queryClient.isFetching()).toBe(0);
      expect(queryClient.isMutating()).toBe(0);
    });

  return {
    /** 別の画面へ移る。 */
    open: async (path: string): Promise<void> => {
      act(() => {
        history.push(path);
      });
      await settle();
    },
    /** 変えた後の取り直しを待ち、この後の応答を止めて、タグの画面へ戻る。 */
    returnToTags: async (): Promise<void> => {
      await settle();
      gate = Promise.withResolvers<undefined>().promise;
      act(() => {
        history.push("/tags");
      });
      await screen.findByRole("button", { name: "タグを追加" });
    },
  };
};

const createArticles = () =>
  createArticleRoutes({
    articles: ["朝", "夜"].map((title) => ({
      title,
      datetime: "2026-12-01T00:00:00Z",
      status: "published",
      tags: [diary],
    })),
  });

/** タグの画面で件数を見た後に、記事「朝」を消す。 */
const deleteArticle = async (routes: FakeRoutes) => {
  const tags = await visitTags(routes, "記事 2");

  await tags.open("/articles");
  await userEvent.click(
    await screen.findByRole("button", { name: "「朝」の操作" }),
  );
  await userEvent.click(screen.getByRole("menuitem", { name: "削除" }));
  await userEvent.click(
    within(await screen.findByRole("dialog")).getByRole("button", {
      name: "削除",
    }),
  );

  return tags;
};

/** タグの画面で件数を見た後に、タグを条件に使うページモジュールの編集の画面を開く。 */
const openPage = async () => {
  const pages = createPageModuleRoutes({
    kinds: [kind],
    pageModules: [page],
  });

  let isUsed = true;

  const tags = await visitTags(
    {
      ...pages.routes,
      ...createTagRoutes({
        tags: [diary],
        uses: {
          pageModules: () =>
            isUsed ? pages.pageModules().map(() => [diary.id]) : [],
        },
      }).routes,
      "admin/pageModules/update": (input) => {
        isUsed = false;

        return pages.routes["admin/pageModules/update"](input);
      },
    },
    "ページモジュール 1",
  );

  await tags.open(`/page-modules/${String(pages.pageModules()[0]?.id)}`);

  return tags;
};

describe("ほかの画面で変えてからタグの画面へ戻った直後の、応答を待つ間", () => {
  test("記事を消すと、減った件数を出す", async () => {
    const { returnToTags } = await deleteArticle(createArticles().routes);

    await screen.findByText("「朝」を削除しました。");
    await returnToTags();
    expect(screen.getByText("記事 1")).toBeDefined();
  });

  test("記事を消せてから応答だけが失敗しても、減った件数を出す", async () => {
    const { routes } = createArticles();

    const { returnToTags } = await deleteArticle({
      ...routes,
      "admin/articles/delete": (input) => {
        routes["admin/articles/delete"](input);

        return failedReply();
      },
    });

    await screen.findByText(/「朝」を削除できませんでした/v);
    await returnToTags();
    expect(screen.getByText("記事 1")).toBeDefined();
  });

  test("ページモジュールを保存して条件を外すと、未使用と出す", async () => {
    const { returnToTags } = await openPage();

    const title = await screen.findByRole<HTMLInputElement>("textbox", {
      name: "タイトル",
    });

    await userEvent.type(title, "2");
    submitByEnter(title);
    await confirmSave();
    await screen.findByText("ページモジュールを更新しました。");
    await returnToTags();
    expect(screen.getByText("未使用")).toBeDefined();
  });

  test("ページモジュールを消すと、未使用と出す", async () => {
    const { returnToTags } = await openPage();

    await userEvent.click(
      await screen.findByRole("button", { name: "ページモジュールを削除" }),
    );
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "削除",
      }),
    );
    await screen.findByText(/を削除しました。/v);
    await returnToTags();
    expect(screen.getByText("未使用")).toBeDefined();
  });
});
