import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmPublication } from "@/testing/forms/confirm-publication";
import { confirmSave } from "@/testing/forms/confirm-save";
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

const setup = async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });
  const path = "/page-modules/" + String(server.pageModules()[0]?.id);

  renderApp({ path, routes: server.routes });

  const title = await screen.findByRole<HTMLInputElement>("textbox", {
    name: "タイトル",
  });

  const info = within(
    screen.getByRole("region", { name: "ページモジュール情報" }),
  );

  return { server, title, info };
};

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const change = async (name: "公開する" | "非公開にする") => {
  await press(name);
  await confirmPublication(name);
};

test("編集の画面で公開と非公開を切り替えると、状態と日時を替え、入力の途中の値を残す", async () => {
  const { server, title, info } = await setup();

  expect(info.getByText("非公開")).toBeDefined();
  expect(info.getByText("—")).toBeDefined();
  await userEvent.type(title, "の続き");
  await change("公開する");

  expect(await info.findByText("公開中")).toBeDefined();
  expect(info.queryByText("—")).toBeNull();
  expect(server.pageModules()[0]?.published).toBe(true);
  expect(title.value).toBe("紹介の続き");
  await screen.findByText("「紹介」を公開しました");

  await change("非公開にする");
  expect(await info.findByText("非公開")).toBeDefined();
  expect(server.pageModules()[0]?.published).toBe(false);
});

test("公開に失敗したら、状態を変えずに知らせ、もう一度押せる", async () => {
  const { server, info } = await setup();

  server.replyNext("admin/pageModules/publish", () => ({
    error: "INTERNAL_SERVER_ERROR",
    defined: false,
  }));
  await change("公開する");
  await screen.findByText(/「紹介」の公開状態を変更できませんでした/v);
  expect(info.getByText("非公開")).toBeDefined();

  await change("公開する");
  expect(await info.findByText("公開中")).toBeDefined();
});

test("公開のリクエストを送信している間に保存しても、公開の応答を待ってから送り、公開中のままにする", async () => {
  const { server, title, info } = await setup();
  const publish = server.routes["admin/pageModules/publish"];
  const held = Promise.withResolvers<undefined>();
  const id = String(server.pageModules()[0]?.id);

  server.replyNext("admin/pageModules/publish", async () => {
    await held.promise;

    return publish({ id });
  });
  await userEvent.type(title, "の続き");
  await change("公開する");
  await press("保存");
  await confirmSave();
  expect(server.pageModules()[0]?.title).toBe("紹介");

  held.resolve(undefined);
  await screen.findByText("ページモジュールを更新しました");
  expect(server.pageModules()[0]).toMatchObject({
    title: "紹介の続き",
    published: true,
  });
  expect(info.getByText("公開中")).toBeDefined();
});

test("公開と非公開は、何が起きるかを見せて確かめ、キャンセルでは変えない", async () => {
  const { server, info } = await setup();

  await press("公開する");

  const dialog = await screen.findByRole("dialog", {
    name: "「紹介」を公開しますか？",
  });

  expect(
    within(dialog).getByText(
      "保存してある内容を、公開サイトから取得できるようになります",
    ),
  ).toBeDefined();
  await userEvent.click(
    within(dialog).getByRole("button", { name: "キャンセル" }),
  );
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  expect(info.getByText("非公開")).toBeDefined();
  expect(server.pageModules()[0]?.published).toBe(false);
});
