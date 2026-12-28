import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { App } from "@/app";
import { createI18n } from "@/i18n/create-i18n";
import { createTestApp } from "@/testing/create-test-app";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { createPasskeyRoutes } from "@/testing/fake-routes/create-passkey-routes";
import { changeTitle } from "@/testing/forms/change-title";
import { pressSave } from "@/testing/forms/press-save";
import { kind } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const failLogOut = async (): Promise<void> => {
  const sidebar = within(await screen.findByRole("complementary"));

  await userEvent.click(sidebar.getByRole("button", { name: "ログアウト" }));
  expect(
    await screen.findByText(
      "ログアウトできませんでした。もう一度試してください。",
    ),
  ).toBeDefined();
};

describe("画面遷移時の失敗 Toast クローズ", () => {
  test("別のパスへ画面を移ると、失敗の Toast だけを閉じ、成功の Toast は残す", async () => {
    const server = createPasskeyRoutes([{ name: "MacBook", backedUp: true }]);

    server.replyNext("admin/session/logOut", () => ({
      error: "INTERNAL_SERVER_ERROR",
      defined: false,
    }));

    renderApp({ path: "/security", routes: server.routes });

    await userEvent.click(
      await screen.findByRole("button", { name: "「MacBook」の名前を変更" }),
    );

    const field = await screen.findByRole("textbox", {
      name: "パスキーの名前",
      description: "64文字まで",
    });

    await userEvent.clear(field);
    await userEvent.type(field, "Mac mini");
    await userEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(
      await screen.findByText("パスキーの名前を変更しました。"),
    ).toBeDefined();

    await failLogOut();

    const sidebar = within(screen.getByRole("complementary"));

    await userEvent.click(
      sidebar.getByRole("link", { name: "ダッシュボード" }),
    );

    const main = within(await screen.findByRole("main"));

    expect(await main.findByRole("heading", { name: "ホーム" })).toBeDefined();
    await waitFor(() => {
      expect(
        screen.queryByText(
          "ログアウトできませんでした。もう一度試してください。",
        ),
      ).toBeNull();
    });
    expect(screen.getByText("パスキーの名前を変更しました。")).toBeDefined();
  });

  test("大文字や末尾スラッシュを含む同一パス上で検索パラメータを変えても失敗の Toast は残し、別パスへ移ると閉じる", async () => {
    const server = createPasskeyRoutes([]);

    server.replyNext("admin/session/logOut", () => ({
      error: "INTERNAL_SERVER_ERROR",
      defined: false,
    }));

    const { router, queryClient } = createTestApp({
      path: "/SECURITY/",
      routes: server.routes,
    });

    render(
      <App i18n={createI18n("ja")} queryClient={queryClient} router={router} />,
    );

    await failLogOut();

    await act(async () => {
      await router.navigate({ href: "/security?filter=1" });
    });

    expect(
      screen.getByText("ログアウトできませんでした。もう一度試してください。"),
    ).toBeDefined();

    await act(async () => {
      await router.navigate({ href: "/" });
    });

    await waitFor(() => {
      expect(
        screen.queryByText(
          "ログアウトできませんでした。もう一度試してください。",
        ),
      ).toBeNull();
    });
  });

  test("作成の画面から種類を選ぶ画面へ戻ると、パスが同じでも失敗の Toast を閉じる", async () => {
    const { routes } = createPageModuleRoutes({
      kinds: [{ ...kind, fields: [] }],
    });

    renderApp({
      path: `/page-modules/new?kind=${kind.name}`,
      routes: {
        ...routes,
        "admin/pageModules/create": () => ({ error: "SLUG_TAKEN" }),
      },
    });

    await userEvent.type(
      await screen.findByRole("textbox", { name: "slug" }),
      "about",
    );
    await changeTitle();
    await pressSave();

    const toast = await within(
      await screen.findByRole("region", { name: /通知/v }),
    ).findByRole("alert");

    await userEvent.click(screen.getByRole("link", { name: "種類の選択" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "変更を破棄" }),
    );
    await screen.findByRole("heading", { name: "新しいページモジュール" });
    await waitFor(() => {
      expect(toast.isConnected).toBe(false);
    });
  });
});
