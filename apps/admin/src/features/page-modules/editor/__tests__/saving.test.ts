import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";

import { kindDefinition } from "@analemma/contract";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmSave } from "@/testing/forms/confirm-save";
import { submitByEnter } from "@/testing/forms/submit-by-enter";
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

const fullKind = {
  ...kind,
  ...kindDefinition.parse({
    ...kind,
    fields: [
      { type: "image", key: "cover", label: "表紙", optional: true },
      {
        type: "repeat",
        key: "rows",
        label: "行",
        fields: [{ type: "text", key: "body", label: "本文" }],
      },
    ],
  }),
};

const fullPage = {
  ...page,
  content: { rows: [{ body: "1" }, { body: "2" }, { body: "3" }] },
};

const titleInput = () =>
  screen.findByRole<HTMLInputElement>("textbox", { name: "タイトル" });

const button = (name: string) => screen.findByRole("button", { name });

const edit = (update: NonNullable<FakeRoutes["admin/pageModules/update"]>) => {
  const server = createPageModuleRoutes({
    kinds: [fullKind],
    pageModules: [fullPage],
  });

  const path = "/page-modules/" + String(server.pageModules()[0]?.id);
  const routes = { ...server.routes, "admin/pageModules/update": update };

  return renderApp({ path, routes });
};

const create = async () => {
  const pending = Promise.withResolvers<undefined>();
  const server = createPageModuleRoutes({ kinds: [kind] });

  const reply = server.routes["admin/pageModules/create"];

  const app = renderApp({
    path: "/page-modules/new",
    routes: {
      ...server.routes,
      "admin/pageModules/create": async (input) => {
        await pending.promise;
        return reply(input);
      },
    },
  });

  await userEvent.click(await button(kind.label));
  await userEvent.type(
    await screen.findByRole("textbox", { name: "slug" }),
    "about",
  );
  await userEvent.type(await titleInput(), "紹介");
  submitByEnter(await titleInput());
  await waitFor(async () => {
    expect((await titleInput()).readOnly).toBe(true);
  });

  return { ...app, pending, server };
};

const FORM_BUTTONS = [
  "ページモジュールを削除",
  "画像一覧から選ぶ（表紙）",
  "行 2 を上へ",
  "行 2 を下へ",
  "行 2 を削除",
  "行を追加",
];

const disabledButtons = () =>
  FORM_BUTTONS.filter((name) =>
    screen.getByRole("button", { name, hidden: true }).hasAttribute("disabled"),
  );

test("保存中はフォームの入力とボタンを止め、成功を Toast で知らせて、そのまま編集を続けられる", async () => {
  const pending = Promise.withResolvers<undefined>();

  const { calls } = edit(async (input) => {
    await pending.promise;
    return { output: { ...fullPage, ...input } };
  });

  const title = await titleInput();

  expect(disabledButtons()).toEqual([]);
  await userEvent.type(title, "X");
  submitByEnter(title);
  await confirmSave();
  await waitFor(() => {
    expect(title.readOnly).toBe(true);
  });

  expect(disabledButtons()).toEqual(FORM_BUTTONS);
  await userEvent.keyboard("追記");
  submitByEnter(title);
  expect(title.value).toBe(page.title + "X");
  expect(
    calls.filter((path) => path === "admin/pageModules/update"),
  ).toHaveLength(1);

  pending.resolve(undefined);
  await screen.findByText("ページモジュールを更新しました。");
  await waitFor(() => {
    expect(title.readOnly).toBe(false);
  });

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(disabledButtons()).toEqual([]);
  expect(document.activeElement).toBe(title);
  await userEvent.keyboard("Y");
  expect(title.value).toBe(page.title + "XY");
});

test("保存に失敗したら、入力とボタンを使えるように戻し、もう一度保存を送れる", async () => {
  const { calls } = edit(() => ({
    error: "INTERNAL_SERVER_ERROR",
    defined: false,
  }));

  const title = await titleInput();

  await userEvent.type(title, "X");
  submitByEnter(title);
  await confirmSave();
  await screen.findByRole("alertdialog");
  await waitFor(() => {
    expect(title.readOnly).toBe(false);
  });
  expect(disabledButtons()).toEqual([]);
  await userEvent.type(title, "Y");
  submitByEnter(title);
  await confirmSave();
  expect(title.value).toBe(page.title + "XY");
  await waitFor(() => {
    expect(
      calls.filter((path) => path === "admin/pageModules/update"),
    ).toHaveLength(2);
  });
});

test("セッション切れで保存できず編集を続けたら、残った入力を選択して使え、もう一度保存を送れる", async () => {
  const { calls } = edit(() => ({ error: "UNAUTHORIZED" }));

  const title = await titleInput();

  await userEvent.type(title, "の下書き");
  submitByEnter(title);
  await confirmSave();
  await userEvent.click(await button("編集を続ける"));
  expect(screen.queryByRole("dialog")).toBeNull();
  await userEvent.type(title, "を保持");
  expect(title.value).toBe("紹介の下書きを保持");
  submitByEnter(title);
  await confirmSave();
  await button("編集を続ける");
  expect(
    calls.filter((path) => path === "admin/pageModules/update"),
  ).toHaveLength(2);
});

test("保存中に履歴で種類を選ぶ画面に移ったら、前の応答が届いても次の種類を選べる", async () => {
  const { history, pending } = await create();

  history.push("/page-modules/new");
  await userEvent.click(await button("変更を破棄"));
  const choice = await button(kind.label);
  pending.resolve(undefined);
  await screen.findByText("ページモジュールを作成しました。");
  await userEvent.click(choice);
  expect(await screen.findByRole("textbox", { name: "slug" })).toBeDefined();
  expect(history.location.pathname).toBe("/page-modules/new");
});

test("作成できたら編集の画面へ移り、作成の Toast を出したままにする", async () => {
  const { history, pending, server } = await create();

  pending.resolve(undefined);
  await screen.findByRole("button", { name: "ページモジュールを削除" });
  expect(history.location.pathname).toBe(
    "/page-modules/" + String(server.pageModules()[0]?.id),
  );

  const toast = screen.getByRole("alertdialog");

  expect(
    within(toast).getByText("ページモジュールを作成しました。"),
  ).toBeDefined();
  expect((await titleInput()).readOnly).toBe(false);
});
