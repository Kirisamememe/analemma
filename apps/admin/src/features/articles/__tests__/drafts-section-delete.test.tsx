import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import type { ReactNode } from "react";

import { DraftsSection } from "../drafts-section";
import * as cards from "../ui/drafts/draft-card";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { loadArticles } from "@/features/articles/queries/articles-query";
import { ARTICLES_QUERY_KEY } from "@/queries/article-list-keys";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const NOTES = { id: "019c0000-0000-7000-8000-0000000000a1", name: "手記" };
const FILM = { id: "019c0000-0000-7000-8000-0000000000a2", name: "フィルム" };

const createServer = () =>
  createArticleRoutes({
    articles: [
      {
        title: "二台のカメラ",
        datetime: "2026-12-03T01:24:00Z",
        opening: "結局、1台に戻した。",
        tags: [NOTES, FILM],
      },
      { title: "冬至の夜", datetime: "2026-12-02T01:24:00Z" },
      { title: "朝の散歩", datetime: "2026-12-01T01:24:00Z" },
      {
        title: "初雪",
        datetime: "2026-11-28T07:30:00Z",
        status: "published",
      },
    ],
    pinned: [NOTES.id],
  });

const hrefOf = (id: string) => `/articles/${id}`;

const Shelf = (): ReactNode => {
  const { api } = useAppContext();

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  return (
    <>
      <DraftsSection hrefOf={hrefOf} />
      <ul aria-label="記事">
        {articles._tag === "Loaded" &&
          articles.data.articles.map(({ id, title }) => (
            <li key={id}>{title}</li>
          ))}
      </ul>
    </>
  );
};

const setUp = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { calls: app.calls, wrapper: withAppProviders(app) };
};

const confirmDelete = async (title: string) => {
  await userEvent.click(
    await screen.findByRole("button", { name: `「${title}」の操作` }),
  );
  await userEvent.click(screen.getByRole("menuitem", { name: "削除" }));
  await userEvent.click(
    within(await screen.findByRole("dialog")).getByRole("button", {
      name: "削除",
    }),
  );
};

const articleTitles = () =>
  within(screen.getByRole("list", { name: "記事" }))
    .queryAllByRole("listitem")
    .map((item) => item.textContent);

const articleCalls = (calls: readonly string[]) =>
  calls.filter((path) => path.startsWith("admin/articles")).toSorted();

describe("下書きの棚での削除", () => {
  test("メニューから削除を選ぶと確かめ、削除で下書きを棚から外して知らせる", async () => {
    const { calls, wrapper } = await setUp(createServer().routes);

    render(<Shelf />, { wrapper });
    await userEvent.click(
      await screen.findByRole("button", { name: "「冬至の夜」の操作" }),
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "削除" }));

    const dialog = await screen.findByRole("dialog", {
      name: "「冬至の夜」を削除しますか?",
    });

    expect(
      within(dialog).getByText("削除した下書きは元に戻せません。"),
    ).toBeDefined();

    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));
    await screen.findByText("「冬至の夜」を削除しました。");

    expect(screen.queryByRole("link", { name: "冬至の夜" })).toBeNull();
    expect(articleTitles()).toEqual(["初雪"]);
    expect(articleCalls(calls)).toEqual([
      "admin/articles/delete",
      "admin/articles/drafts",
      "admin/articles/list",
    ]);
  });

  test("下書きを削除すると、次のカード(末尾なら前)のリンクへ focus を移す", async () => {
    render(<Shelf />, await setUp(createServer().routes));

    await confirmDelete("冬至の夜");
    await screen.findByText("「冬至の夜」を削除しました。");
    await waitFor(() => {
      expect(
        document.activeElement ===
          screen.getByRole("link", { name: "朝の散歩" }),
      ).toBe(true);
    });

    await confirmDelete("朝の散歩");
    await screen.findByText("「朝の散歩」を削除しました。");
    await waitFor(() => {
      expect(
        document.activeElement ===
          screen.getByRole("link", { name: "二台のカメラ" }),
      ).toBe(true);
    });
  });

  test("1枚の削除を送っている間も、棚から外した後も、前と後ろに残るカードを再レンダリングしない", async () => {
    using card = spyOn(cards.DraftCard, "type");
    const { routes } = createServer();
    const sent = Promise.withResolvers<undefined>();

    const { wrapper } = await setUp({
      ...routes,
      "admin/articles/delete": async (input) => {
        await sent.promise;

        return routes["admin/articles/delete"](input);
      },
    });

    render(<Shelf />, { wrapper });
    await screen.findByRole("link", { name: "冬至の夜" });

    const rendered = () =>
      card.mock.calls.filter(([props]) => props.draft.title !== "冬至の夜")
        .length;

    const others = rendered();

    await confirmDelete("冬至の夜");
    await within(screen.getByRole("dialog")).findByRole("progressbar", {
      name: "処理中",
    });

    expect(rendered()).toBe(others);

    sent.resolve(undefined);
    await screen.findByText("「冬至の夜」を削除しました。");

    expect(screen.queryByRole("link", { name: "冬至の夜" })).toBeNull();
    expect(rendered()).toBe(others);
  });

  test("最後の下書きを削除すると、棚を閉じて focus の移し先を呼び、確かめも閉じる", async () => {
    const onLastRemoved = mock<() => void>();

    const { routes } = createArticleRoutes({
      articles: [{ title: null, datetime: "2026-12-02T01:24:00Z" }],
    });

    render(
      <DraftsSection hrefOf={hrefOf} onLastRemoved={onLastRemoved} />,
      await setUp(routes),
    );

    await confirmDelete("無題");
    await screen.findByText("「無題」を削除しました。");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(screen.queryByRole("heading", { name: "下書き" })).toBeNull();
    expect(onLastRemoved).toHaveBeenCalledTimes(1);
  });
});
