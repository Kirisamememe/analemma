import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmSave } from "@/testing/forms/confirm-save";
import { page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const CHANGED = "変更あり";

const fields = [
  { type: "text", key: "lead", label: "リード文", optional: true },
  { type: "number", key: "since", label: "年", optional: true },
  { type: "boolean", key: "shown", label: "出す", default: false },
  {
    type: "repeat",
    key: "rows",
    label: "行",
    optional: true,
    fields: [{ type: "text", key: "body", label: "本文" }],
  },
] as const;

const edit = async () => {
  const server = createPageModuleRoutes({
    kinds: [{ name: page.kind, label: "紹介", fields: [...fields] }],
    pageModules: [
      {
        ...page,
        content: { lead: "はじめに", since: 7, rows: [{ body: "1" }] },
      },
    ],
  });

  renderApp({
    path: "/page-modules/" + String(server.pageModules()[0]?.id),
    routes: server.routes,
  });

  const lead = await screen.findByRole<HTMLInputElement>("textbox", {
    name: "リード文",
  });

  return { server, lead };
};

const button = (name: string) => screen.getByRole("button", { name });
const canSave = () => !button("保存").hasAttribute("disabled");

test("値を変えるとその欄に「変更あり」を出して保存を押せるようにし、元の値に戻すと消す", async () => {
  const { lead } = await edit();

  expect(canSave()).toBe(false);
  expect(screen.queryByText(CHANGED)).toBeNull();

  await userEvent.type(lead, "!");
  expect(screen.getAllByText(CHANGED)).toHaveLength(1);
  expect(canSave()).toBe(true);

  await userEvent.click(screen.getByRole("checkbox", { name: /出す/v }));
  expect(screen.getAllByText(CHANGED)).toHaveLength(2);
  await userEvent.click(screen.getByRole("checkbox", { name: /出す/v }));
  await userEvent.type(lead, "{Backspace}");
  expect(screen.queryByText(CHANGED)).toBeNull();
  expect(canSave()).toBe(false);
});

test("保存すると、送った値を元にして変更を消し、次に開いたときの値へ戻すと変更に数える", async () => {
  const { lead } = await edit();

  await userEvent.type(lead, "!");
  await userEvent.click(button("保存"));
  await confirmSave();
  await screen.findByText("ページモジュールを更新しました");
  await waitFor(() => {
    expect(canSave()).toBe(false);
  });
  expect(screen.queryByText(CHANGED)).toBeNull();

  await userEvent.type(lead, "{Backspace}");
  expect(screen.getAllByText(CHANGED)).toHaveLength(1);
});

test("前後に空白のあるタイトルを保存すると、server が保存した値にそろえ、変更に数えない", async () => {
  const { server } = await edit();

  const title = screen.getByRole<HTMLInputElement>("textbox", {
    name: "タイトル",
  });

  await userEvent.type(title, "の続き ");
  await userEvent.click(button("保存"));
  await confirmSave();
  await screen.findByText("ページモジュールを更新しました");
  await waitFor(() => {
    expect(title.value).toBe(page.title + "の続き");
  });
  expect(server.pageModules()[0]?.title).toBe(title.value);
  expect(canSave()).toBe(false);
  expect(screen.queryByText(CHANGED)).toBeNull();
});

test("repeat の要素を足すと、repeat の見出しに1つだけ出す", async () => {
  await edit();
  await userEvent.click(button("行を追加"));

  const rows = within(screen.getByRole("group", { name: "行" }));

  expect(rows.getAllByText(CHANGED)).toHaveLength(1);
  expect(screen.getAllByText(CHANGED)).toHaveLength(1);
  expect(canSave()).toBe(true);
});

test("作成の画面では、入力しても、repeat の要素を足しても「変更あり」を出さない", async () => {
  const kinds = [{ name: page.kind, label: "紹介", fields: [...fields] }];
  const { routes } = createPageModuleRoutes({ kinds, pageModules: [] });

  renderApp({ path: "/page-modules/new", routes });
  await userEvent.click(await screen.findByRole("button", { name: /紹介/v }));
  await userEvent.type(
    await screen.findByRole("textbox", { name: "リード文" }),
    "!",
  );
  await userEvent.click(button("行を追加"));

  expect(screen.queryByText(CHANGED)).toBeNull();
  expect(canSave()).toBe(true);
});

test("数値として確定していない入力(「-」だけなど)しか無くても、保存を押せる", async () => {
  await edit();

  const since = screen.getByRole("textbox", { name: "年" });

  await userEvent.clear(since);
  await userEvent.type(since, "-");
  expect(canSave()).toBe(true);
  expect(screen.queryByText(CHANGED)).toBeNull();
});
