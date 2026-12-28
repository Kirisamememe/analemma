import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { kindDefinition } from "@analemma/contract";

import { KINDS_QUERY_KEY } from "@/features/page-modules/kinds/queries/kinds-query";
import { type FakeReply, wrapFakeRoute } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmSave } from "@/testing/forms/confirm-save";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const setup = async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });
  const app = renderApp({ path: "/page-modules", routes: server.routes });
  await findCardLink();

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

const findCardLink = () => screen.findByRole("link", { name: page.title });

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
  await userEvent.click(await findCardLink());
  await findTitle();
};

const backToList = async () => {
  await userEvent.click(
    screen.getByRole("link", { name: "ページモジュールの一覧" }),
  );
  await findCardLink();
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
    expect(screen.queryByRole("link", { name: page.title })).toBeNull();
  });
});

test("保存した変更が一覧に届くまでは、変更の前の一覧を出さずに読み込み中にする", async () => {
  const { server } = await setup();
  await edit();
  await userEvent.type(await findTitle(), "と経歴");

  const held = Promise.withResolvers<FakeReply<"admin/pageModules/list">>();
  server.replyNext("admin/pageModules/list", () => held.promise);
  await pressFirst("保存");
  await confirmSave();
  await screen.findByText("ページモジュールを更新しました。");
  await userEvent.keyboard("{Escape}");
  await userEvent.click(
    screen.getByRole("link", { name: "ページモジュールの一覧" }),
  );
  await screen.findByText("読み込んでいます");
  expect(screen.queryByRole("link", { name: page.title })).toBeNull();

  held.resolve({
    output: {
      pageModules: server
        .pageModules()
        .map(({ content: _content, ...summary }) => summary),
    },
  });
  await screen.findByRole("link", { name: `${page.title}と経歴` });
});

test("編集を開くたびに種類の定義を取得し、届くまで前の定義のフォームを出さない", async () => {
  const { server } = await setup();
  await edit();
  expect(screen.queryByRole("textbox", { name: "リード文" })).toBeNull();
  await backToList();

  const held = holdDefinition(server);
  await userEvent.click(await findCardLink());
  await screen.findByText("読み込んでいます");
  expect(screen.queryByRole("textbox", { name: "タイトル" })).toBeNull();

  held.resolve({ output: updatedKind });
  await screen.findByRole("textbox", { name: "リード文" });
});

test("種類を選ぶたびに定義を取得し、届くまで前の定義のフォームを出さない", async () => {
  const { server } = await setup();
  await userEvent.click(await openPicker());
  await findTitle();
  await userEvent.click(screen.getByRole("link", { name: "種類の選択" }));

  const choice = await findButton(kind.label);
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
  await findButton("プロフィール");
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();
});

test("件数を数える一覧を取り直せなかったときも知らせ、やり直すと新しい件数を出す", async () => {
  const { queryClient, server } = await setup();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  server.replyNext("admin/pageModules/list", () => offline);
  await openPicker();
  await screen.findByText(REFRESH_FAILURE);
  expect(screen.getByText("作成済み 1件")).toBeDefined();

  server.replyNext("admin/pageModules/list", () => ({
    output: { pageModules: [] },
  }));
  await userEvent.click(screen.getByText("もう一度試す"));
  await waitFor(() => {
    expect(screen.queryByText("作成済み 1件")).toBeNull();
  });
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();
});

test("種類を読めず、件数の一覧も取り直せないときは、やり直すボタンを1つだけ出す", async () => {
  const { queryClient, server } = await setup();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  queryClient.removeQueries({ queryKey: KINDS_QUERY_KEY });
  server.replyNext("admin/kinds/list", () => offline);
  server.replyNext("admin/pageModules/list", () => offline);
  await pressFirst("新しいページモジュール");
  await screen.findByRole("button", { name: "もう一度試す" });
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expect(screen.getAllByRole("button", { name: "もう一度試す" })).toHaveLength(
    1,
  );
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();
});

test("一覧を読み込めないときは知らせを重ねず、1回の操作で、取り直せなかった種類もまとめてやり直す", async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });

  const list = server.routes["admin/pageModules/list"];
  let isListBroken = true;

  const { queryClient } = renderApp({
    path: "/page-modules/new",
    routes: {
      ...server.routes,
      "admin/pageModules/list": wrapFakeRoute(list, (input) =>
        isListBroken ? offline : list(input),
      ),
    },
  });

  await findButton(kind.label);
  queryClient.setDefaultOptions({ queries: { retry: false } });
  server.replyNext("admin/kinds/list", () => offline);
  await userEvent.click(
    screen.getByRole("link", { name: "ページモジュールの一覧" }),
  );
  await screen.findByText(
    "ページモジュールを読み込めませんでした",
    {},
    { timeout: 5000 },
  );
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();

  isListBroken = false;
  await userEvent.click(button("もう一度試す"));
  await findCardLink();
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();
});
