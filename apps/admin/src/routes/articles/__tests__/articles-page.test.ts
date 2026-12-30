import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";
import type { FakeReply } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const LIST = "admin/articles/list";
const FAILURE = "最新のコンテンツを取得できませんでした";
const OFFLINE = { error: "INTERNAL_SERVER_ERROR", defined: false } as const;

const open = () => {
  const { routes } = createArticleRoutes({
    articles: [
      { title: "初雪", datetime: "2026-11-28T07:30:00Z", status: "published" },
    ],
  });

  const replies: Array<
    () => FakeReply<typeof LIST> | Promise<FakeReply<typeof LIST>>
  > = [];

  const session = { isActive: true };

  const app = renderApp({
    path: "/articles",
    routes: {
      ...routes,
      [LIST]: () =>
        session.isActive
          ? (replies.shift()?.() ?? routes[LIST]())
          : { error: "UNAUTHORIZED" },
      "admin/session/get": () =>
        session.isActive
          ? routes["admin/session/get"]()
          : { error: "UNAUTHORIZED" },
    },
  });

  app.queryClient.setDefaultOptions({ queries: { retry: false } });

  return { ...app, replies, session };
};

const findArticle = () => screen.findByRole("link", { name: /初雪/v });
const main = () => within(screen.getByRole("main"));

const leaveAndReturn = async () => {
  const nav = within(screen.getByRole("navigation", { name: "メイン" }));

  await userEvent.click(nav.getByRole("link", { name: "タグ管理" }));
  await screen.findByRole("button", { name: "タグを追加" });
  await userEvent.click(nav.getByRole("link", { name: "記事" }));
};

test("一覧に戻ると、取得済みの記事をすぐに出し、裏で取り直した内容に替える", async () => {
  const { calls, replies } = open();
  await findArticle();

  const held = Promise.withResolvers<FakeReply<typeof LIST>>();
  replies.push(() => held.promise);
  await leaveAndReturn();
  expect(main().getByRole("link", { name: /初雪/v })).toBeDefined();
  expect(calls.filter((path) => path === LIST)).toHaveLength(2);

  held.resolve({ output: { articles: [], drafts: [] } });
  await waitFor(() => {
    expect(main().queryByRole("link", { name: /初雪/v })).toBeNull();
  });
});

test("取り直せなかったら、記事を残したまま知らせ、その場でやり直せる", async () => {
  const { replies } = open();
  await findArticle();
  expect(screen.queryByText(FAILURE)).toBeNull();

  replies.push(() => OFFLINE);
  await leaveAndReturn();
  await screen.findByText(FAILURE);
  expect(main().getByRole("link", { name: /初雪/v })).toBeDefined();

  await userEvent.click(screen.getByText("もう一度試す"));
  await waitFor(() => {
    expect(screen.queryByText(FAILURE)).toBeNull();
  });
});

test("セッションが切れたら、離れた後も残していた一覧を消す", async () => {
  const { queryClient, history, session } = open();
  await findArticle();
  session.isActive = false;
  await userEvent.click(
    within(screen.getByRole("navigation", { name: "メイン" })).getByRole(
      "link",
      { name: "タグ管理" },
    ),
  );
  await waitFor(() => {
    expect(history.location.pathname).toBe("/login");
  });
  expect(queryClient.getQueryData(ALL_ARTICLES_KEY)).toBeUndefined();
});

test("タグだけが残っていて、記事もタグも読み込めないときは、最新を取得できなかった知らせを重ねず、1回の操作で取り直す", async () => {
  const { routes } = createArticleRoutes({
    articles: [
      { title: "初雪", datetime: "2026-11-28T07:30:00Z", status: "published" },
    ],
  });

  const server = { isBroken: false };

  const { queryClient } = renderApp({
    path: "/tags",
    routes: {
      ...routes,
      [LIST]: () => (server.isBroken ? OFFLINE : routes[LIST]()),
      "admin/tags/list": (input) =>
        server.isBroken ? OFFLINE : routes["admin/tags/list"](input),
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  await screen.findByRole("button", { name: "タグを追加" });
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  server.isBroken = true;
  await userEvent.click(
    within(screen.getByRole("navigation", { name: "メイン" })).getByRole(
      "link",
      { name: "記事" },
    ),
  );
  await screen.findByRole("heading", { name: "記事を読み込めませんでした" });
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expect(screen.queryByText(FAILURE)).toBeNull();

  server.isBroken = false;
  await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
  await findArticle();
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expect(screen.queryByText(FAILURE)).toBeNull();
});
