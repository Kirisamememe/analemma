import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { type KindDefinitionInput, articleList } from "@analemma/contract";

import { wrapFakeRoute } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const GEAR: KindDefinitionInput = {
  name: "gear",
  label: "道具の一覧",
  fields: [
    { key: "lead", type: "text", label: "リード文", optional: true },
    {
      key: "items",
      type: "repeat",
      label: "道具",
      fields: [{ key: "photo", type: "image", label: "道具の画像" }],
    },
  ],
};

const openPicker = (customKinds: readonly KindDefinitionInput[]) => {
  const server = createPageModuleRoutes({
    kinds: [articleList.definition, ...customKinds],
    pageModules: [
      { kind: articleList.name, slug: "notes", title: "手記" },
      { kind: articleList.name, slug: "tech", title: "技術のメモ" },
    ],
  });

  return renderApp({ path: "/page-modules/new", routes: server.routes });
};

const findGroup = async (name: string) =>
  within(await screen.findByRole("region", { name }));

test("種類を読み込んでいる間を知らせ、読めたら種類と、種類を追加する方法を出す", async () => {
  const { routes } = createPageModuleRoutes({
    kinds: [articleList.definition],
  });

  const pending = Promise.withResolvers<undefined>();
  const list = routes["admin/kinds/list"];

  renderApp({
    path: "/page-modules/new",
    routes: {
      ...routes,
      "admin/kinds/list": wrapFakeRoute(list, async (input) => {
        await pending.promise;

        return list(input);
      }),
    },
  });

  expect(await screen.findByText("読み込んでいます")).toBeDefined();
  pending.resolve(undefined);
  expect(await screen.findByRole("button", { name: "記事一覧" })).toBeDefined();
  await userEvent.click(screen.getByText("定義の書き方とコマンド例"));
  expect(
    screen.getByText("analemma push-kinds ./src/lib/kinds.ts"),
  ).toBeDefined();
});

test("種類をプリセットとカスタムに分け、入れ子の中も含めたフィールドと、作った件数を見せる", async () => {
  openPicker([GEAR]);

  const presets = await findGroup("プリセット");
  const preset = presets.getByRole("button", { name: "記事一覧" });

  expect(presets.queryByRole("button", { name: "道具の一覧" })).toBeNull();
  expect(await within(preset).findByText("作成済み 2件")).toBeDefined();
  expect(within(preset).getByText("記事コレクション")).toBeDefined();

  const customs = await findGroup("カスタム");
  const gear = within(customs.getByRole("button", { name: "道具の一覧" }));

  expect(gear.getByText("リード文")).toBeDefined();
  expect(gear.getByText("任意")).toBeDefined();
  expect(gear.getByText("道具の画像")).toBeDefined();
  expect(gear.queryByText(/作成済み/v)).toBeNull();
});

test("公開サイトが定義した種類が無ければ、カスタムに空の状態を出す", async () => {
  openPicker([]);

  const customs = await findGroup("カスタム");

  expect(
    customs.getByRole("heading", { name: "カスタムの種類はまだありません" }),
  ).toBeDefined();
});

test("カードを押すと、その種類の作成の画面を開く", async () => {
  openPicker([GEAR]);
  await userEvent.click(
    await screen.findByRole("button", { name: "道具の一覧" }),
  );
  expect(await screen.findByRole("textbox", { name: /slug/v })).toBeDefined();
  expect(
    screen.getByRole("heading", { name: "道具の一覧のフィールド" }),
  ).toBeDefined();
});

test("種類の一覧を読めないときも、種類を追加する方法を出す", async () => {
  const { routes } = createPageModuleRoutes({ kinds: [] });

  renderApp({
    path: "/page-modules/new",
    routes: {
      ...routes,
      "admin/kinds/list": () => ({
        error: "INTERNAL_SERVER_ERROR",
        defined: false,
      }),
    },
  });

  expect(
    await screen.findByRole(
      "button",
      { name: "もう一度試す" },
      { timeout: 5000 },
    ),
  ).toBeDefined();
  expect(
    screen.getByRole("complementary", {
      name: "ページモジュールの種類を追加するには",
    }),
  ).toBeDefined();
});
