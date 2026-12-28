import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { createResizableLayout } from "@/testing/forms/resizable-layout";
import { WIDE_LAYOUT } from "@/testing/forms/wide-layout";
import { renderApp } from "@/testing/render-app";

beforeEach(() => {
  spyOn(displays, "useIsDisplayed").mockReturnValue(WIDE_LAYOUT);
});

afterEach(() => {
  cleanup();
  mock.restore();
});

const setUp = (opens: "list" | "editor") => {
  const server = createPageModuleRoutes({
    kinds: [{ name: "page", label: "基本のページ", fields: [] }],
    pageModules: [
      { kind: "page", slug: "about", title: "About", published: true },
      { kind: "page", slug: "colophon", title: "Colophon" },
    ],
  });

  const [about] = server.pageModules();

  const app = renderApp({
    path:
      opens === "list" ? "/page-modules" : "/page-modules/" + String(about?.id),
    routes: server.routes,
  });

  return { server, id: String(about?.id), ...app };
};

const openDelete = async (): Promise<HTMLElement> => {
  await userEvent.click(
    await screen.findByRole("button", { name: "ページモジュールを削除" }),
  );

  return screen.findByRole("dialog", { name: "「About」を削除しますか?" });
};

describe("usePageDeletion", () => {
  test("一覧のカードのメニューには削除を置かず、編集の画面にだけ置く", async () => {
    setUp("list");

    await userEvent.click(
      await screen.findByRole("button", { name: "「About」の操作" }),
    );
    await screen.findByRole("menu");

    expect(screen.queryByRole("menuitem", { name: /削除/v })).toBeNull();
  });

  test("タイトルを見せて確かめ、削除したら一覧に戻り、Toast で知らせる", async () => {
    const { server, history } = setUp("editor");
    const dialog = await openDelete();

    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「About」を削除しました。",
    );
    await waitFor(() => {
      expect(history.location.pathname).toBe("/page-modules");
    });
    expect(await screen.findByRole("link", { name: "Colophon" })).toBeDefined();
    expect(screen.queryByRole("link", { name: "About" })).toBeNull();
    expect(server.pageModules().map(({ slug }) => slug)).toEqual(["colophon"]);
  });

  test("一覧を読んだ後に開いても、戻った一覧に削除したページを一瞬も出さない", async () => {
    const { server, history, id } = setUp("list");
    const listing = Promise.withResolvers<undefined>();

    await screen.findByRole("link", { name: "About" });
    history.push("/page-modules/" + id);
    const dialog = await openDelete();

    server.replyNext("admin/pageModules/list", async () => {
      await listing.promise;

      return server.routes["admin/pageModules/list"](undefined);
    });
    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));
    await waitFor(() => {
      expect(server.pageModules()).toHaveLength(1);
    });

    expect(screen.queryByRole("link", { name: "About" })).toBeNull();
    listing.resolve(undefined);
    expect(await screen.findByRole("link", { name: "Colophon" })).toBeDefined();
    expect(screen.queryByRole("link", { name: "About" })).toBeNull();
  });

  test("値を変えたままでも、削除したら確かめずに一覧に戻る", async () => {
    const { history } = setUp("editor");

    await userEvent.type(
      await screen.findByRole("textbox", { name: "タイトル" }),
      "の続き",
    );
    await userEvent.click(
      within(await openDelete()).getByRole("button", { name: "削除" }),
    );

    await waitFor(() => {
      expect(history.location.pathname).toBe("/page-modules");
    });
    expect(
      screen.queryByRole("dialog", { name: "保存していない変更があります" }),
    ).toBeNull();
  });

  test("応答を待つ間にほかの画面へ移っていたら、削除できても一覧へは移らない", async () => {
    const { server, history, id } = setUp("editor");
    const deleting = Promise.withResolvers<undefined>();
    const dialog = await openDelete();

    server.replyNext("admin/pageModules/delete", async () => {
      await deleting.promise;

      return server.routes["admin/pageModules/delete"]({ id });
    });
    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));
    history.push("/");
    await screen.findByRole("heading", { name: "ホーム" });
    deleting.resolve(undefined);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「About」を削除しました。",
    );
    expect(history.location.pathname).toBe("/");
  });

  test("応答を待つ間に画面が広くなって情報の欄が替わっても、削除できたら一覧に戻る", async () => {
    mock.restore(); // 狭い画面で始める
    using layout = createResizableLayout();
    const { server, history, id } = setUp("editor");
    const deleting = Promise.withResolvers<undefined>();

    await userEvent.click(
      await screen.findByRole("button", { name: "ページモジュールの情報" }),
    );

    const dialog = await openDelete();

    server.replyNext("admin/pageModules/delete", async () => {
      await deleting.promise;

      return server.routes["admin/pageModules/delete"]({ id });
    });
    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));
    layout.widen();
    deleting.resolve(undefined);

    await waitFor(() => {
      expect(history.location.pathname).toBe("/page-modules");
    });
  });

  test("キャンセルしたら、削除しない", async () => {
    const { server, calls, history, id } = setUp("editor");
    const dialog = await openDelete();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "キャンセル" }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(calls).not.toContain("admin/pageModules/delete");
    expect(server.pageModules()).toHaveLength(2);
    expect(history.location.pathname).toBe("/page-modules/" + id);
  });

  test("ほかで消えていたら、Dialog を開いたまま Toast で知らせ、削除のボタンを止める", async () => {
    const { server, id } = setUp("editor");
    const dialog = await openDelete();

    server.routes["admin/pageModules/delete"]({ id });
    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "このページモジュールはもうありません。",
    );
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(
      within(dialog)
        .getByRole("button", { name: "削除" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  test("削除できなければ、Dialog を開いたまま Toast で知らせ、閉じると Toast も閉じる", async () => {
    const { server } = setUp("editor");
    const dialog = await openDelete();

    server.replyNext("admin/pageModules/delete", () => ({
      error: "INTERNAL_SERVER_ERROR",
      defined: false,
    }));
    await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "ページモジュールを削除できませんでした。もう一度試してください。",
    );
    expect(server.pageModules()).toHaveLength(2);

    await userEvent.click(
      within(dialog).getByRole("button", { name: "キャンセル" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    await waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });
});
