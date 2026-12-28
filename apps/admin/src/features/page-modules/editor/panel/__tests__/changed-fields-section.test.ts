import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmSave } from "@/testing/forms/confirm-save";
import { WIDE_LAYOUT } from "@/testing/forms/wide-layout";
import { page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

beforeEach(() => {
  spyOn(displays, "useIsDisplayed").mockReturnValue(WIDE_LAYOUT);
});

afterEach(() => {
  cleanup();
  mock.restore();
});

const fields = [
  { type: "text", key: "lead", label: "リード文", optional: true },
  {
    type: "repeat",
    key: "rows",
    label: "行",
    optional: true,
    fields: [{ type: "text", key: "body", label: "本文" }],
  },
] as const;

const kinds = [{ name: page.kind, label: "紹介", fields: [...fields] }];
const content = { lead: "はじめに", rows: [{ body: "1" }, { body: "2" }] };

const edit = async () => {
  const server = createPageModuleRoutes({
    kinds,
    pageModules: [{ ...page, content }],
  });

  renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });
  await screen.findByRole("textbox", { name: "リード文" });

  return server;
};

const input = (name: string) =>
  screen.getByRole<HTMLInputElement>("textbox", { name });

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const confirm = async (field: string, answer: string) => {
  await press(`「${field}」をリセット`);

  const dialog = within(
    await screen.findByRole("dialog", {
      name: `「${field}」をリセットしますか？`,
    }),
  );

  await userEvent.click(dialog.getByRole("button", { name: answer }));
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
};

const listed = () =>
  within(screen.getByRole("region", { name: "変更したフィールド" }))
    .getAllByRole("button", { name: /^(?!.*(?:をリセット|を見る)$)/v })
    .map(({ textContent }) => textContent);

test("変えたフィールドを画面の順に並べ、無くなれば一覧ごと消す", async () => {
  await edit();
  expect(screen.queryByText("変更したフィールド")).toBeNull();

  await userEvent.type(input("リード文"), "!");
  await userEvent.type(input("タイトル"), "!");
  expect(listed()).toEqual(["タイトル", "リード文"]);
  expect(screen.getByText("2件")).toBeDefined();

  await userEvent.type(input("リード文"), "{Backspace}");
  await userEvent.type(input("タイトル"), "{Backspace}");
  expect(screen.queryByText("変更したフィールド")).toBeNull();
});

test("変えたフィールドの名前を押すと、その欄を画面の真ん中に見せて、最初の入力欄に focus を移す", async () => {
  await edit();

  const second = within(screen.getByRole("group", { name: "行 2" }));
  const body = second.getByRole("textbox", { name: "本文" });

  await userEvent.type(body, "!");
  await userEvent.type(input("タイトル"), "!");

  using scroll = spyOn(Element.prototype, "scrollIntoView");

  await press("行 2 / 本文");
  expect(scroll.mock.calls).toEqual([
    [{ behavior: "smooth", block: "center" }],
  ]);
  expect(scroll.mock.contexts[0]).toHaveProperty(
    "textContent",
    "本文必須変更あり1,000文字まで",
  );
  expect(document.activeElement).toBe(body);
});

test("repeat の名前を押すと、見出しを画面の真ん中に見せる", async () => {
  await edit();
  await press("行を追加");

  using scroll = spyOn(Element.prototype, "scrollIntoView");

  await press("行");
  expect(scroll.mock.calls).toEqual([
    [{ behavior: "smooth", block: "center" }],
  ]);
  expect(scroll.mock.contexts[0]).toHaveProperty("textContent", "行");
});

test("リセットは、確かめてから選んだフィールドだけを保存した値に戻し、キャンセルでは残す", async () => {
  await edit();
  await userEvent.type(input("リード文"), "!");
  await userEvent.type(input("タイトル"), "!");

  await confirm("リード文", "キャンセル");
  expect(input("リード文").value).toBe("はじめに!");

  await confirm("リード文", "リセット");
  expect(input("リード文").value).toBe("はじめに");
  expect(input("タイトル").value).toBe("紹介!");
  expect(listed()).toEqual(["タイトル"]);
});

test("変更内容のボタンは、選んだフィールドだけの前後の違いを見せる", async () => {
  await edit();
  await userEvent.type(input("リード文"), "!");
  await userEvent.type(input("タイトル"), "!");
  await press("「リード文」の変更内容を見る");

  const dialog = await screen.findByRole("dialog", { name: "変更内容" });

  expect(
    within(dialog)
      .getAllByRole("heading", { level: 3 })
      .map(({ textContent }) => textContent),
  ).toEqual(["リード文"]);
  expect(dialog.textContent).toContain("はじめに!");

  await userEvent.click(within(dialog).getByRole("button", { name: "閉じる" }));
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  expect(input("リード文").value).toBe("はじめに!");
});

test("slug のリセットは、入力の誤りも消す", async () => {
  await edit();
  await userEvent.type(input("slug"), "?");
  await userEvent.tab();
  await screen.findByText("slug の文字と長さを確認してください。");

  await confirm("slug", "リセット");
  expect(input("slug").value).toBe(page.slug);
  await waitFor(() => {
    expect(
      screen.queryByText("slug の文字と長さを確認してください。"),
    ).toBeNull();
  });
});

test("repeat のリセットは、足した要素を消し、外した要素と中の変更を戻し、保存できる形にする", async () => {
  const server = await edit();

  await userEvent.type(
    within(screen.getByRole("group", { name: "行 1" })).getByRole("textbox"),
    "!",
  );
  await press("行 2 を削除");
  await press("行を追加");
  expect(listed()).toEqual(["行"]);

  await confirm("行", "リセット");

  const bodies = ["行 1", "行 2"].map(
    (name) =>
      within(screen.getByRole("group", { name })).getByRole<HTMLInputElement>(
        "textbox",
      ).value,
  );

  expect(bodies).toEqual(["1", "2"]);
  expect(screen.queryByRole("group", { name: "行 3" })).toBeNull();
  expect(screen.queryByText("変更あり")).toBeNull();

  await userEvent.type(input("リード文"), "!");
  await press("保存");
  await confirmSave();
  await screen.findByText("ページモジュールを更新しました。");
  expect(server.pageModules()[0]?.content).toEqual({
    ...content,
    lead: "はじめに!",
  });
});

test("新しいページモジュールでは、一覧を出さない", async () => {
  renderApp({
    path: "/page-modules/new?kind=" + page.kind,
    routes: createPageModuleRoutes({ kinds }).routes,
  });
  await userEvent.type(
    await screen.findByRole("textbox", { name: "タイトル" }),
    "紹介",
  );
  expect(screen.queryByText("変更したフィールド")).toBeNull();
});
