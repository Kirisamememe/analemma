import { act, cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const session = {
  "admin/session/get": () => ({
    output: { expiresAt: "2026-11-23T00:00:00.000Z" },
  }),
};

test("読み込む間に一覧へ戻るリンクへ移した focus を、編集のフォームを出した後も残す", async () => {
  const loading = Promise.withResolvers<undefined>();

  renderApp({
    path: "/page-modules/" + page.id,
    routes: {
      ...session,
      "admin/pageModules/get": () => ({ output: page }),
      "admin/kinds/get": async () => {
        await loading.promise;

        return { output: kind };
      },
    },
  });

  await screen.findByText("読み込んでいます");

  const ready = within(screen.getByRole("main"))
    .getAllByRole("status")
    .find((region) => region.textContent === "");

  if (ready === undefined) {
    throw new Error("フォームの表示を伝える領域がありません");
  }

  const back = screen.getByRole("link", { name: "ページモジュールの一覧" });

  act(() => {
    back.focus();
  });
  loading.resolve(undefined);
  await screen.findByRole("textbox", { name: "タイトル" });

  expect(ready.isConnected).toBe(true);
  expect(ready.textContent).toBe("編集フォームを表示しました。");
  expect(document.activeElement).toBe(back);
});
