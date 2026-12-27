import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import { articleList } from "@analemma/contract";

import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const findInfo = async () =>
  within(await screen.findByRole("region", { name: "ページモジュールの情報" }));

const edit = async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });

  renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });

  return findInfo();
};

test("編集の画面では、種類・区分と、公開した日時・最終更新日時・作成日時を出す", async () => {
  const info = await edit();

  expect(info.getAllByRole("term").map((term) => term.textContent)).toEqual([
    "種類",
    "区分",
    "定義の最終更新",
    "公開した日時",
    "最終更新日時",
    "作成日時",
  ]);
  expect(info.getByText("カスタム")).toBeDefined();
  expect(info.queryByRole("button", { name: "選び直す" })).toBeNull();
});

test("作成の画面では日時を出さず、公開できず、種類を選び直せる", async () => {
  const { history } = renderApp({
    path: "/page-modules/new?kind=" + articleList.definition.name,
    routes: createPageModuleRoutes({ kinds: [articleList.definition] }).routes,
  });

  const info = await findInfo();

  expect(info.getAllByRole("term").map((term) => term.textContent)).toEqual([
    "種類",
    "区分",
    "定義の最終更新",
  ]);
  expect(info.getByText("プリセット")).toBeDefined();
  expect(
    info.getByRole("button", { name: "公開する" }).hasAttribute("disabled"),
  ).toBe(true);

  await userEvent.click(info.getByRole("button", { name: "選び直す" }));
  await waitFor(() => {
    expect(history.location.search).toBe("");
  });
});

test("取得のコードは入力中の slug に合わせて替わり、そのままコピーできる", async () => {
  using write = spyOn(navigator.clipboard, "writeText").mockResolvedValue(
    undefined,
  );

  const info = await edit();

  await userEvent.type(screen.getByRole("textbox", { name: "slug" }), "-2");

  const code = 'pageModules.get(profile, "about-2")';

  expect(info.getByText(code)).toBeDefined();
  await userEvent.click(info.getByRole("button", { name: "コードをコピー" }));
  expect(write.mock.calls).toEqual([[code]]);
  expect(
    await info.findByText("コードをクリップボードにコピーしました。"),
  ).toBeDefined();
});

test("コピーできなければ、手でコピーするように知らせる", async () => {
  using write = spyOn(navigator.clipboard, "writeText").mockRejectedValue(
    new DOMException("denied", "NotAllowedError"),
  );

  const info = await edit();

  await userEvent.click(info.getByRole("button", { name: "コードをコピー" }));
  expect(
    await screen.findByText(/コードを選んで、手でコピーしてください/v),
  ).toBeDefined();
  expect(write).toHaveBeenCalled();
});
