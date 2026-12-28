import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";
import type { FakeRoutes } from "@/testing/create-fake-api";
import { changeTitle } from "@/testing/forms/change-title";
import { pressSave } from "@/testing/forms/press-save";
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

const routes = {
  "admin/session/get": () => ({ output: { expiresAt: page.createdAt } }),
  "admin/kinds/get": () => ({ output: kind }),
  "admin/pageModules/get": () => ({ output: page }),
} satisfies FakeRoutes;

const edit = (overrides: FakeRoutes) =>
  renderApp({
    path: "/page-modules/" + page.id,
    routes: { ...routes, ...overrides },
  });

test("種類を選ぶと slug の欄に focus を移し、作成の送信中の二重送信を防ぎ、履歴を置き換えて編集画面を開く", async () => {
  const pending = Promise.withResolvers<undefined>();
  let sent: unknown;

  const { history, calls } = renderApp({
    path: "/page-modules/new",
    routes: {
      ...routes,
      "admin/kinds/list": () => ({ output: { kinds: [kind] } }),
      "admin/pageModules/create": async (input) => {
        sent = input;
        await pending.promise;

        return { output: page };
      },
    },
  });

  await userEvent.click(await screen.findByRole("button", { name: "紹介" }));

  const slug = await screen.findByRole<HTMLInputElement>("textbox", {
    name: "slug",
  });

  await waitFor(() => {
    expect(document.activeElement).toBe(slug);
  });
  await userEvent.type(slug, "about");
  await userEvent.type(
    screen.getByRole("textbox", { name: "タイトル" }),
    "紹介",
  );
  const length = history.length;
  const create = screen.getByRole("button", { name: "保存" });
  submitByEnter(slug);
  await waitFor(() => {
    expect(create.getAttribute("aria-disabled")).toBe("true");
  });

  await userEvent.click(create);

  submitByEnter(slug);
  expect(
    calls.filter((path) => path === "admin/pageModules/create"),
  ).toHaveLength(1);
  expect(sent).toEqual({
    kind: "profile",
    slug: "about",
    title: "紹介",
    content: {},
  });
  pending.resolve(undefined);
  await screen.findByText("ページモジュールを作成しました。");
  await screen.findByRole("button", { name: "ページモジュールを削除" });
  expect(history.location.pathname).toBe("/page-modules/" + page.id);
  expect(history.length).toBe(length);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("行を動かし、追加・削除して保存しても各段の定義に無いキーを保ち、issue は送った並びの行に付く", async () => {
  const name = { type: "text", key: "name", label: "名前" };

  const fields = fieldDefinitions.parse([
    { type: "group", key: "hero", label: "見出し", fields: [name] },
    { type: "repeat", key: "rows", label: "行", fields: [name] },
  ]);

  let sent: unknown;
  edit({
    "admin/kinds/get": () => ({ output: { ...kind, fields } }),
    "admin/pageModules/get": () => ({
      output: {
        ...page,
        content: {
          legacy: null,
          hero: { name: "紹介", other: 1 },
          rows: [
            { name: "A", extra: "a" },
            { name: "B", extra: "b" },
            { name: "C", extra: "c" },
          ],
        },
      },
    }),
    "admin/pageModules/update": (input) => {
      sent = input;
      return {
        error: "INVALID_CONTENT",
        data: {
          issues: [
            { path: ["rows", 0, "name"], code: "too_big", message: "English" },
            { path: ["hero"], code: "custom", message: "English" },
            { path: ["rows"], code: "custom", message: "English" },
            { path: ["missing"], code: "invalid_format", message: "English" },
          ],
        },
      };
    },
  });
  await userEvent.click(
    await screen.findByRole("button", { name: "行 2 を上へ" }),
  );
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "行 1 を下へ" }),
    );
  });
  await userEvent.click(screen.getByRole("button", { name: "行 2 を削除" }));
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "行 2 を削除" }),
    );
  });
  await userEvent.click(screen.getByRole("button", { name: "行を追加" }));
  await userEvent.type(
    within(screen.getByRole("group", { name: "行 3" })).getByRole("textbox", {
      name: "名前",
    }),
    "D",
  );
  await pressSave();

  const invalid = await screen.findByRole("textbox", {
    name: "名前",
    description: "1,000文字まで 長すぎます。",
  });

  expect(invalid).toBe(screen.getByDisplayValue("B"));
  expect(sent).toEqual({
    id: page.id,
    slug: "about",
    title: "紹介",
    content: {
      legacy: null,
      hero: { name: "紹介", other: 1 },
      rows: [
        { name: "B", extra: "b" },
        { name: "C", extra: "c" },
        { name: "D" },
      ],
    },
  });
  const description = "値を確認してください。";
  const group = screen.getByRole("group", { name: "見出し", description });
  await waitFor(() => {
    expect(document.activeElement).toBe(group);
  });
  expect(within(group).getByRole("alert").textContent).toBe(description);
  expect(screen.getByRole("group", { name: "行", description })).toBeDefined();
  expect(await screen.findByText(/種類の定義が変わった可能性/v)).toBeDefined();
  expect(await screen.findByText(/missing.*形式/v)).toBeDefined();
  await userEvent.click(screen.getByRole("button", { name: "行 1 を下へ" }));
  expect(
    within(screen.getByRole("group", { name: "行 2" })).getByRole("textbox", {
      description: "1,000文字まで 長すぎます。",
    }),
  ).toBe(invalid);
  await userEvent.type(invalid, "2");
  expect(screen.queryByText("長すぎます。")).toBeNull();
});

test("更新時の NOT_FOUND は、失敗の Toast で知らせる", async () => {
  edit({ "admin/pageModules/update": () => ({ error: "NOT_FOUND" }) });
  await changeTitle();
  await pressSave();

  const toast = await within(
    await screen.findByRole("region", { name: /通知/v }),
  ).findByRole("alert");

  expect(toast.textContent).toBe("このページモジュールはもうありません。");
});

test("保存の失敗を Toast で知らせ、送り直して成功したら失敗の知らせが消える", async () => {
  let failed = false;
  edit({
    "admin/pageModules/update": () => {
      if (failed) return { output: page };

      failed = true;

      return { error: "INTERNAL_SERVER_ERROR", defined: false };
    },
  });
  await changeTitle();
  await pressSave();

  const toast = await within(
    await screen.findByRole("region", { name: /通知/v }),
  ).findByRole("alert");

  expect(toast.textContent).toBe(
    "ページモジュールを保存できませんでした。もう一度試してください。",
  );
  expect(screen.getAllByRole("alert")).toEqual([toast]);
  await pressSave();
  await screen.findByText("ページモジュールを更新しました。");
  await waitFor(() => {
    expect(toast.isConnected).toBe(false);
  });
});

test("slug の重複は Toast と入力欄で知らせて入力欄に focus を移し、変更すると入力欄の知らせを消す", async () => {
  edit({ "admin/pageModules/update": () => ({ error: "SLUG_TAKEN" }) });
  await changeTitle();
  await pressSave();
  const taken = "この slug は、ほかのページモジュールが使っています。";

  const input = await screen.findByRole("textbox", {
    name: "slug",
    description: new RegExp(taken, "v"),
  });

  const toast = await within(
    screen.getByRole("region", { name: /通知/v }),
  ).findByRole("alert");

  expect(toast.textContent).toBe(taken);
  await waitFor(() => {
    expect(document.activeElement).toBe(input);
  });
  await userEvent.type(input, "-2");
  expect(input.getAttribute("aria-invalid")).toBeNull();
  expect(
    screen.queryByRole("textbox", {
      name: "slug",
      description: new RegExp(taken, "v"),
    }),
  ).toBeNull();
});

test("slug は blur、空のタイトルは送信時に知らせてタイトルに focus を移し、種類が消えた場合は作成時に Toast で知らせる", async () => {
  const { calls } = renderApp({
    path: "/page-modules/new?kind=profile",
    routes: {
      ...routes,
      "admin/pageModules/create": () => ({ error: "UNKNOWN_KIND" }),
    },
  });

  const slug = await screen.findByRole("textbox", { name: "slug" });
  await userEvent.type(slug, "A");
  await userEvent.tab();
  expect(
    await screen.findByText("slug の文字と長さを確認してください。"),
  ).toBeDefined();
  await userEvent.clear(slug);
  await userEvent.type(slug, "about");
  await pressSave();
  expect(
    await screen.findByText(
      "タイトルは1〜200文字で、改行を使わずに入力してください。",
    ),
  ).toBeDefined();
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "タイトル" }),
    );
  });
  expect(calls).not.toContain("admin/pageModules/create");
  await userEvent.type(
    screen.getByRole("textbox", { name: "タイトル" }),
    "紹介",
  );
  await pressSave();
  expect((await screen.findByRole("alert")).textContent).toBe(
    "この種類はもうありません。",
  );
});

test("値を変えたまま一覧へ移ろうとすると確かめ、編集を続けると値を残し、破棄すると移る", async () => {
  const { history } = edit({});
  const title = await screen.findByRole("textbox", { name: "タイトル" });

  await userEvent.type(title, "の続き");
  await userEvent.click(
    screen.getByRole("link", { name: "ページモジュールの一覧" }),
  );

  const dialog = await screen.findByRole("dialog", {
    name: "保存していない変更があります",
  });

  await userEvent.click(
    within(dialog).getByRole("button", { name: "編集を続ける" }),
  );
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  expect(history.location.pathname).toBe("/page-modules/" + page.id);
  expect(
    screen.getByRole<HTMLInputElement>("textbox", { name: "タイトル" }).value,
  ).toBe("紹介の続き");

  await userEvent.click(
    screen.getByRole("link", { name: "ページモジュールの一覧" }),
  );
  await userEvent.click(
    within(
      await screen.findByRole("dialog", {
        name: "保存していない変更があります",
      }),
    ).getByRole("button", { name: "変更を破棄" }),
  );
  await waitFor(() => {
    expect(history.location.pathname).toBe("/page-modules");
  });
});

test("値を変えていないときと、変えた値を保存した後は、確かめずに移る", async () => {
  const { history } = edit({
    "admin/pageModules/update": (input) => ({ output: { ...page, ...input } }),
  });

  const title = await screen.findByRole("textbox", { name: "タイトル" });

  await userEvent.type(title, "X");
  await userEvent.clear(title);
  await userEvent.type(title, "紹介");
  history.push("/");
  await screen.findByRole("heading", { name: "ホーム" });
  history.push("/page-modules/" + page.id);

  await userEvent.type(
    await screen.findByRole("textbox", { name: "タイトル" }),
    "の続き",
  );
  await pressSave();
  await screen.findByText("ページモジュールを更新しました。");
  history.push("/");

  expect(await screen.findByRole("heading", { name: "ホーム" })).toBeDefined();
  expect(screen.queryByRole("dialog")).toBeNull();
});
