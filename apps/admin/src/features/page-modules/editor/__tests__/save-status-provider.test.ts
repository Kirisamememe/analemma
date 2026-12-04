import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import type { FakeRoutes } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const titleInput = () =>
  screen.findByRole<HTMLInputElement>("textbox", { name: "タイトル" });

const button = (name: string) => screen.findByRole("button", { name });
const dialog = (name: string) => screen.findByRole("dialog", { name });

const edit = (update: NonNullable<FakeRoutes["admin/pageModules/update"]>) => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });
  const path = "/page-modules/" + String(server.pageModules()[0]?.id);
  const routes = { ...server.routes, "admin/pageModules/update": update };

  return renderApp({ path, routes });
};

test("編集を送ったら背景の操作を止め、成功の表示に切り替わった後に閉じて編集を続けられる", async () => {
  const pending = Promise.withResolvers<undefined>();

  const { calls } = edit(async (input) => {
    await pending.promise;
    return { output: { ...page, ...input } };
  });

  const title = await titleInput();

  await userEvent.type(title, "X{Enter}");

  const saving = await dialog("ページモジュールを保存しています");

  await userEvent.keyboard("追記");
  expect(title.value).toBe(page.title + "X");
  await userEvent.keyboard("{Escape}");
  await userEvent.click(document.body);
  expect(within(saving).queryByRole("button")).toBeNull();
  expect(
    calls.filter((path) => path === "admin/pageModules/update"),
  ).toHaveLength(1);

  pending.resolve(undefined);

  const saved = await dialog("ページモジュールを更新しました。");

  expect(saved).toBe(saving);
  expect(screen.queryByRole("alert")).toBeNull();
  await userEvent.click(within(saved).getByRole("button", { name: "閉じる" }));
  await userEvent.type(await titleInput(), "Y");
  expect((await titleInput()).value).toBe(page.title + "XY");
});

test("セッション切れで保存できず編集を続けたら、残った入力を選択して使え、もう一度保存を送れる", async () => {
  const { calls } = edit(() => ({ error: "UNAUTHORIZED" }));

  const title = await titleInput();

  await userEvent.type(title, "の下書き{Enter}");
  await userEvent.click(await button("編集を続ける"));
  expect(screen.queryByRole("dialog")).toBeNull();
  await userEvent.type(title, "を保持");
  expect(title.value).toBe("紹介の下書きを保持");
  await userEvent.type(title, "{Enter}");
  await button("編集を続ける");
  expect(
    calls.filter((path) => path === "admin/pageModules/update"),
  ).toHaveLength(2);
});

test("保存中に履歴で種類を選ぶ画面に移ったら、前の応答が届いても次の種類を選べる", async () => {
  const pending = Promise.withResolvers<undefined>();

  const server = createPageModuleRoutes({ kinds: [kind] });
  server.replyNext("admin/pageModules/create", async () => {
    await pending.promise;
    return { output: page };
  });

  const { history } = renderApp({
    path: "/page-modules/new",
    routes: server.routes,
  });

  await userEvent.click(await button(kind.label));
  await userEvent.type(
    await screen.findByRole("textbox", { name: "slug" }),
    "about",
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "タイトル" }),
    "紹介{Enter}",
  );
  await dialog("ページモジュールを保存しています");
  history.push("/page-modules/new");
  await userEvent.click(await button("変更を破棄"));
  const choice = await button(kind.label);
  pending.resolve(undefined);
  await userEvent.click(choice);
  expect(await screen.findByRole("textbox", { name: "slug" })).toBeDefined();
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("作成直後の編集画面で完了の Dialog を開いたまま一覧へ移ると Dialog が閉じる", async () => {
  const server = createPageModuleRoutes({ kinds: [kind] });
  server.replyNext("admin/pageModules/create", () => ({ output: page }));

  const { history } = renderApp({
    path: "/page-modules/new",
    routes: server.routes,
  });

  await userEvent.click(await button(kind.label));
  await userEvent.type(
    await screen.findByRole("textbox", { name: "slug" }),
    "about",
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "タイトル" }),
    "紹介{Enter}",
  );
  await dialog("ページモジュールを作成しました。");
  expect(history.location.pathname).toBe("/page-modules/" + page.id);

  history.push("/page-modules");
  await screen.findByRole("heading", { name: "ページモジュール" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("作成直後の完了 Dialog を閉じると、遷移先の編集画面の slug 欄へ focus が移る", async () => {
  const server = createPageModuleRoutes({ kinds: [kind] });

  renderApp({
    path: "/page-modules/new",
    routes: server.routes,
  });

  await userEvent.click(await button(kind.label));
  await userEvent.type(
    await screen.findByRole("textbox", { name: "slug" }),
    "about",
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "タイトル" }),
    "紹介{Enter}",
  );

  const created = await dialog("ページモジュールを作成しました。");

  await screen.findByRole("heading", {
    name: "ページモジュールを編集",
    hidden: true,
  });
  await userEvent.click(
    within(created).getByRole("button", { name: "閉じる" }),
  );

  const slug = await screen.findByRole("textbox", { name: "slug" });

  await waitFor(() => {
    expect(document.activeElement).toBe(slug);
  });
});
