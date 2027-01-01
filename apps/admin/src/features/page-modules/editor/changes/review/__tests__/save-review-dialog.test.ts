import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmSave } from "@/testing/forms/confirm-save";
import { page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const text = (key: string, label: string) =>
  ({ type: "text", key, label, optional: true }) as const;

const kinds = [
  {
    name: page.kind,
    label: "紹介",
    fields: [
      text("lead", "リード文"),
      { type: "boolean", key: "shown", label: "出す", default: false } as const,
      {
        type: "number",
        key: "since",
        label: "年",
        optional: true,
      } as const,
      {
        type: "repeat",
        key: "rows",
        label: "行",
        optional: true,
        fields: [text("body", "本文")],
      } as const,
    ],
  },
];

const setup = async (published = false) => {
  const server = createPageModuleRoutes({
    kinds,
    pageModules: [
      {
        ...page,
        published,
        content: { rows: [{ body: "A" }, { body: "B" }, { body: "C" }] },
      },
    ],
  });

  const app = renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });

  await screen.findByRole("textbox", { name: "リード文" });

  const updates = () =>
    app.calls.filter((path) => path === "admin/pageModules/update").length;

  return { server, updates };
};

const input = (name: string) => screen.getByRole("textbox", { name });

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const openReview = async (count: number) => {
  await press("保存");

  return within(
    await screen.findByRole("dialog", {
      name: `${String(count)}件の変更を保存しますか？`,
    }),
  );
};

test("変えたフィールドだけの前後を見せ、保存を選ぶまで送らない", async () => {
  const { server, updates } = await setup();

  await userEvent.type(input("リード文"), "はじめに");
  await userEvent.click(screen.getByRole("checkbox", { name: /出す/v }));

  const dialog = await openReview(2);

  expect(
    dialog.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
  ).toEqual(["リード文", "出す"]);
  expect(dialog.getByText("未入力")).toBeDefined();
  expect(dialog.getByText("はじめに")).toBeDefined();
  expect(dialog.getByText("オフ")).toBeDefined();
  expect(dialog.getByText("オン")).toBeDefined();
  expect(updates()).toBe(0);

  await confirmSave();
  await screen.findByText("ページモジュールを更新しました");
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  expect(updates()).toBe(1);
  expect(server.pageModules()[0]?.content).toMatchObject({
    lead: "はじめに",
    shown: true,
  });
});

test("キャンセルすると送らず、変更を残して、続けて編集できる", async () => {
  const { updates } = await setup();

  await userEvent.type(input("リード文"), "はじめ");
  await userEvent.click(
    (await openReview(1)).getByRole("button", { name: "キャンセル" }),
  );
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  await waitFor(() => {
    expect(input("リード文").hasAttribute("readonly")).toBe(false);
  });
  await userEvent.type(input("リード文"), "に");
  expect(screen.getByDisplayValue("はじめに")).toBeDefined();
  expect(updates()).toBe(0);
});

test("repeat は、消した・動かした・足した要素を示し、残した要素の中の変更も見せる", async () => {
  await setup();
  await userEvent.type(
    within(screen.getByRole("group", { name: "行 2" })).getByRole("textbox"),
    "2",
  );
  await press("行 1 を削除");
  await press("行 2 を上へ");
  await press("行を追加");

  const dialog = await openReview(1);

  expect(
    dialog.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
  ).toEqual(["行", "行 2 / 本文"]);
  expect(dialog.getByText("行 1「A」を削除")).toBeDefined();
  expect(dialog.getByText("行 3「C」を1番目へ移動")).toBeDefined();
  expect(dialog.getByText("行 3を追加")).toBeDefined();
});

test.each([
  [true, 1],
  [false, 0],
])(
  "公開しているか(%s)で、公開サイトも変わる注意を出し分ける",
  async (published, count) => {
    await setup(published);
    await userEvent.type(input("リード文"), "!");
    expect(
      (await openReview(1)).queryAllByText(/公開サイトに渡す内容も変わります/v),
    ).toHaveLength(count);
  },
);

test("server が断ったら、Dialog を閉じて、エラーのある欄に focus を移す", async () => {
  const { server } = await setup();

  server.replyNext("admin/pageModules/update", () => ({ error: "SLUG_TAKEN" }));
  await userEvent.type(input("slug"), "-2");
  await openReview(1);
  await confirmSave();
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "slug" }),
    );
  });
  expect(screen.getByDisplayValue("about-2")).toBeDefined();
});

test("数値として確定していない入力(「-」だけなど)しか無ければ、確認も保存もしない", async () => {
  const { updates } = await setup();

  await userEvent.type(input("年"), "-");
  await press("保存");
  await waitFor(() => {
    expect(input("リード文").hasAttribute("readonly")).toBe(false);
  });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(updates()).toBe(0);
});

test("新しいページモジュールは、確かめずに作る", async () => {
  const server = createPageModuleRoutes({ kinds });

  renderApp({
    path: "/page-modules/new?kind=" + page.kind,
    routes: server.routes,
  });
  await userEvent.type(
    await screen.findByRole("textbox", { name: "slug" }),
    "about",
  );
  await userEvent.type(input("タイトル"), "紹介");
  await press("保存");
  await screen.findByText("ページモジュールを作成しました");
  expect(server.pageModules()).toHaveLength(1);
});
