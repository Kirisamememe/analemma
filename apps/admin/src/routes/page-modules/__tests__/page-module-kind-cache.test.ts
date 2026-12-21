import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, setSystemTime, test } from "bun:test";

import { kindDefinition } from "@analemma/contract";

import {
  PAGE_MODULE_KINDS_KEY,
  KINDS_QUERY_KEY,
} from "@/features/page-modules/kinds/queries/kinds-query";
import type { FakeReply } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(() => {
  cleanup();
  setSystemTime();
});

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

test("種類の一覧は15分以内なら取り直さず、期限後は元の選択肢を出してから新しいラベルを反映する", async () => {
  const { calls, server } = await setup();
  const now = Date.now();
  setSystemTime(now + 14 * 60_000);
  await openPicker();
  await backToList();
  expect(calls.filter((path) => path === "admin/kinds/list")).toHaveLength(1);

  const held = Promise.withResolvers<FakeReply<"admin/kinds/list">>();
  server.replyNext("admin/kinds/list", () => held.promise);
  setSystemTime(now + 16 * 60_000);
  await openPicker();
  await waitFor(() => {
    expect(calls.filter((path) => path === "admin/kinds/list")).toHaveLength(2);
  });

  held.resolve(updatedList);
  await findButton("プロフィール");
});

test("ほかのタブを開くと種類の一覧を捨て、戻ったときに取り直す", async () => {
  const { calls, queryClient } = await setup();
  const nav = within(screen.getByRole("navigation"));
  await userEvent.click(nav.getByRole("link", { name: "ホーム" }));
  await screen.findByRole("heading", { name: "ホーム" });
  expect(
    queryClient.getQueriesData({ queryKey: PAGE_MODULE_KINDS_KEY }),
  ).toEqual([]);

  await userEvent.click(nav.getByRole("link", { name: "ページモジュール" }));
  await listRow();
  expect(calls.filter((path) => path === "admin/kinds/list")).toHaveLength(2);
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

test("種類の一覧を更新できなかったときだけ、前の種類を選べるまま再読み込みできる", async () => {
  const { queryClient, server } = await setup();
  expect(screen.queryByRole("button", { name: "再読み込み" })).toBeNull();
  queryClient.setQueryDefaults(KINDS_QUERY_KEY, { retry: false });
  server.replyNext("admin/kinds/list", () => offline);
  setSystemTime(Date.now() + 16 * 60_000);
  const choice = await openPicker();
  const retry = await findButton("再読み込み");
  expect(choice.hasAttribute("disabled")).toBe(false);
  server.replyNext("admin/kinds/list", () => updatedList);
  await userEvent.click(retry);
  const updated = await findButton("プロフィール");
  await waitFor(() => {
    expect(document.activeElement === updated).toBe(true);
  });
  expect(screen.queryByRole("button", { name: "再読み込み" })).toBeNull();
});
