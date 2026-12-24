import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { kindDefinition } from "@analemma/contract";

import type { FakeReply } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const setup = async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });
  const app = renderApp({ path: "/page-modules", routes: server.routes });
  await listRow();

  return { ...app, server };
};

const withFields = (fields: unknown[]) => ({
  ...kind,
  ...kindDefinition.parse({ ...kind, fields }),
});

const updatedKind = withFields([
  { key: "lead", type: "text", label: "リード文" },
]);

const updatedList = { output: { kinds: [{ ...kind, label: "プロフィール" }] } };
const REFRESH_FAILURE = "最新のコンテンツを取得できませんでした";
const offline = { error: "INTERNAL_SERVER_ERROR", defined: false } as const;

const findTitle = () => screen.findByRole("textbox", { name: "タイトル" });
const findButton = (name: string) => screen.findByRole("button", { name });
const button = (name: string) => screen.getByRole("button", { name });

type PageModuleServer = ReturnType<typeof createPageModuleRoutes>;

const holdDefinition = (server: PageModuleServer) => {
  const held = Promise.withResolvers<FakeReply<"admin/kinds/get">>();
  server.replyNext("admin/kinds/get", () => held.promise);

  return held;
};

const listRow = () =>
  screen.findByRole("button", { name: `「${page.title}」を編集` });

const pressFirst = async (name: string | RegExp) => {
  const [first] = screen.getAllByRole("button", { name });

  if (first === undefined) throw new Error("ボタンがありません");

  await userEvent.click(first);
};

const openPicker = async () => {
  await pressFirst("新しいページモジュール");
  return findButton(kind.label);
};

const edit = async () => {
  await userEvent.click(await findButton("「紹介」を編集"));
  await findTitle();
};

const backToList = async () => {
  await userEvent.click(
    screen.getByRole("link", { name: "ページモジュールの一覧" }),
  );
  await listRow();
};

test("一覧へ戻ると、取得済みのページモジュールをすぐに出し、取り直した内容に替える", async () => {
  const { server } = await setup();
  await openPicker();

  const held = Promise.withResolvers<FakeReply<"admin/pageModules/list">>();
  server.replyNext("admin/pageModules/list", () => held.promise);
  await backToList();
  expect(screen.queryByText("読み込んでいます")).toBeNull();

  held.resolve({ output: { pageModules: [] } });
  await waitFor(() => {
    expect(
      screen.queryByRole("button", { name: `「${page.title}」を編集` }),
    ).toBeNull();
  });
});

test("保存した変更が一覧に届くまでは、変更の前の一覧を出さずに読み込み中にする", async () => {
  const { server } = await setup();
  await edit();
  await userEvent.type(await findTitle(), "と経歴");

  const held = Promise.withResolvers<FakeReply<"admin/pageModules/list">>();
  server.replyNext("admin/pageModules/list", () => held.promise);
  await pressFirst("保存");
  await screen.findByText("ページモジュールを更新しました。");
  await userEvent.keyboard("{Escape}");
  await userEvent.click(
    screen.getByRole("link", { name: "ページモジュールの一覧" }),
  );
  await screen.findByText("読み込んでいます");
  expect(
    screen.queryByRole("button", { name: `「${page.title}」を編集` }),
  ).toBeNull();

  held.resolve({
    output: {
      pageModules: server
        .pageModules()
        .map(({ content: _content, ...summary }) => summary),
    },
  });
  await screen.findByRole("button", {
    name: `「${page.title}と経歴」を編集`,
  });
});

test("編集を開くたびに種類の定義を取得し、届くまで前の定義のフォームを出さない", async () => {
  const { server } = await setup();
  await edit();
  expect(screen.queryByRole("textbox", { name: "リード文" })).toBeNull();
  await backToList();

  const held = holdDefinition(server);
  await userEvent.click(await findButton("「紹介」を編集"));
  await screen.findByText("読み込んでいます");
  expect(screen.queryByRole("textbox", { name: "タイトル" })).toBeNull();

  held.resolve({ output: updatedKind });
  await screen.findByRole("textbox", { name: "リード文" });
});

test("種類を選ぶたびに定義を取得し、届くまで前の定義のフォームを出さない", async () => {
  const { server } = await setup();
  await userEvent.click(await openPicker());
  await findTitle();
  await backToList();

  const choice = await openPicker();
  const held = holdDefinition(server);
  await userEvent.click(choice);
  await screen.findByText("読み込んでいます");
  expect(screen.queryByRole("textbox", { name: "タイトル" })).toBeNull();

  held.resolve({ output: updatedKind });
  await screen.findByRole("textbox", { name: "リード文" });
});

test("見つからなかった種類を選び直すと、定義を取り直す", async () => {
  const { server, calls } = await setup();
  server.replyNext("admin/kinds/get", () => ({ error: "NOT_FOUND" }));
  await userEvent.click(await openPicker());
  await screen.findByText("この種類はもうありません。");
  await userEvent.click(button("種類を選び直す"));
  await userEvent.click(await findButton(kind.label));
  await findTitle();
  expect(calls.filter((path) => path === "admin/kinds/get")).toHaveLength(2);
});

test("種類の一覧を取り直せなかったときだけ、前の種類を選べるままやり直せる", async () => {
  const { queryClient, server } = await setup();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();
  server.replyNext("admin/kinds/list", () => offline);
  const choice = await openPicker();
  await screen.findByText(REFRESH_FAILURE);
  expect(choice.hasAttribute("disabled")).toBe(false);
  server.replyNext("admin/kinds/list", () => updatedList);
  await userEvent.click(screen.getByText("もう一度試す"));
  const updated = await findButton("プロフィール");
  await waitFor(() => {
    expect(document.activeElement === updated).toBe(true);
  });
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();
});

test("種類が無い画面で取り直しに成功したら、一覧へ戻るリンクに focus を移す", async () => {
  const server = createPageModuleRoutes({ kinds: [] });

  const { history, queryClient } = renderApp({
    path: "/page-modules/new",
    routes: server.routes,
  });

  await screen.findByText("選べる種類がありません");
  queryClient.setDefaultOptions({ queries: { retry: false } });
  history.push("/page-modules");
  await screen.findByText("ページモジュールはまだありません");
  server.replyNext("admin/kinds/list", () => offline);
  history.push("/page-modules/new");
  await screen.findByText(REFRESH_FAILURE);
  await userEvent.click(screen.getByText("もう一度試す"));
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("link", { name: "ページモジュールの一覧" }),
    );
  });
});

test("一覧を読み込めないときは知らせを重ねず、読み込めた後に、取り直せなかった種類をやり直せる", async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });

  const { queryClient } = renderApp({
    path: "/page-modules/new",
    routes: server.routes,
  });

  await findButton(kind.label);
  queryClient.setDefaultOptions({ queries: { retry: false } });
  server.replyNext("admin/pageModules/list", () => offline);
  server.replyNext("admin/kinds/list", () => offline);
  await userEvent.click(
    screen.getByRole("link", { name: "ページモジュールの一覧" }),
  );
  await screen.findByText("ページモジュールを読み込めませんでした");
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();

  await userEvent.click(button("もう一度試す"));
  await listRow();
  await screen.findByText(REFRESH_FAILURE);
  await userEvent.click(screen.getByText("もう一度試す"));
  await waitFor(() => {
    expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();
  });
});
