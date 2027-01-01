import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { type FakeReply, wrapFakeRoute } from "@/testing/create-fake-api";
import { createPageModuleRoutes } from "@/testing/fake-routes/create-page-module-routes";
import { confirmSave } from "@/testing/forms/confirm-save";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const clickSave = async (user: ReturnType<typeof userEvent.setup>) => {
  const [save] = screen.getAllByRole("button", { name: "保存" });

  if (save === undefined) throw new Error("保存のボタンがありません");

  await user.click(save);
};

const session = {
  "admin/session/get": () => ({
    output: { expiresAt: "2026-11-23T00:00:00.000Z" },
  }),
};

test("ページモジュールと種類の定義を読み終えるまで、タイトルもフォームも出さずに読み込み中のままにする", async () => {
  const pageReply = Promise.withResolvers<FakeReply<"admin/pageModules/get">>();
  const kindReply = Promise.withResolvers<FakeReply<"admin/kinds/get">>();

  const { calls } = renderApp({
    path: "/page-modules/" + page.id,
    routes: {
      "admin/session/get": () => ({
        output: { expiresAt: "2026-11-23T00:00:00.000Z" },
      }),
      "admin/pageModules/get": () => pageReply.promise,
      "admin/kinds/get": () => kindReply.promise,
    },
  });

  const loading = await screen.findByText("読み込んでいます");

  await waitFor(() => {
    expect(calls).toContain("admin/pageModules/get");
  });
  expect(calls).not.toContain("admin/kinds/get");
  pageReply.resolve({ output: page });

  await waitFor(() => {
    expect(calls).toContain("admin/kinds/get");
  });
  expect(screen.getByText("読み込んでいます")).toBe(loading); // 種類を読む間も、同じ読み込み中の欄を出し続ける
  expect(screen.queryByText(page.title)).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();

  kindReply.resolve({
    output: {
      ...kind,
      label: "紹介のページ",
      fields: [
        { key: "lead", type: "text", label: "リード文", optional: false },
      ],
    },
  });

  expect(
    await screen.findByRole("heading", { name: "紹介のページのフィールド" }),
  ).toBeDefined();
  expect(screen.queryByText("読み込んでいます")).toBeNull();
});

const risings = (element: Element | null): Element[] =>
  element === null
    ? []
    : [
        ...(element.matches(".page-enter-animation") ? [element] : []),
        ...risings(element.parentElement),
      ];

test("読み込み中の欄は動かさず、読み終えて出したフォームを、1回だけ浮かび上がらせる", async () => {
  const reply = Promise.withResolvers<FakeReply<"admin/pageModules/get">>();

  const { routes } = createPageModuleRoutes({
    kinds: [kind],
    pageModules: [page],
  });

  renderApp({
    path: "/page-modules/" + page.id,
    routes: { ...routes, "admin/pageModules/get": () => reply.promise },
  });

  expect(risings(await screen.findByText("読み込んでいます"))).toEqual([]); // ここで動かすと、フォームが出る前に終わる
  reply.resolve({ output: page });
  expect(
    risings(await screen.findByRole("textbox", { name: "slug" })),
  ).toHaveLength(1);
});

test("見出しは入力中のタイトルに合わせて替わり、空にすると保存済みのタイトルに戻る", async () => {
  renderApp({
    path: "/page-modules/" + page.id,
    routes: {
      ...session,
      "admin/pageModules/get": () => ({ output: page }),
      "admin/kinds/get": () => ({ output: kind }),
    },
  });

  const title = await screen.findByRole("textbox", { name: "タイトル" });
  const heading = screen.getByRole("heading", { level: 1 });

  await userEvent.type(title, "のページ");
  expect(heading.textContent).toBe("紹介のページ");

  await userEvent.clear(title);
  expect(heading.textContent).toBe("紹介");
});

test("編集するページモジュールが無いときは種類を取得しない", async () => {
  const { calls } = renderApp({
    path: "/page-modules/019affff-0000-7000-8000-000000000001",
    routes: {
      ...session,
      "admin/pageModules/get": () => ({ error: "NOT_FOUND" }),
    },
  });

  expect(
    await screen.findByText("このページモジュールはもうありません"),
  ).toBeDefined();
  expect(calls).not.toContain("admin/kinds/get");
});
test("種類の読み込みに失敗しても、取得したページモジュールを確認して削除できる", async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });
  const [target] = server.pageModules();

  if (target === undefined) throw new Error("ページモジュールがありません");

  renderApp({
    path: "/page-modules/" + target.id,
    routes: {
      ...server.routes,
      "admin/kinds/get": () => ({
        error: "INTERNAL_SERVER_ERROR",
        defined: false,
      }),
    },
  });
  const alert = await screen.findByRole("alert", {}, { timeout: 5000 });

  expect(
    within(alert).getByRole("heading", {
      name: "種類の定義を読み込めませんでした",
    }),
  ).toBeDefined();
  expect(
    within(alert).getByText(
      "内容のフィールドは、種類の定義をもとに表示します。接続を確かめてから、もう一度試してください。",
    ),
  ).toBeDefined();
  await userEvent.click(
    screen.getByRole("button", { name: "ページモジュールを削除" }),
  );

  const dialog = await screen.findByRole("dialog", {
    name: "「紹介」を削除しますか？",
  });

  await userEvent.click(within(dialog).getByRole("button", { name: "削除" }));
  await screen.findByRole("heading", {
    name: "ページモジュールはまだありません",
  });
  expect(server.pageModules()).toHaveLength(0);
}, 10000);
test("種類の定義を読み込めなければ、もう一度試すと、取り直す間は削除を止め、取れたら編集のフォームを出す", async () => {
  const server = createPageModuleRoutes({ kinds: [kind], pageModules: [page] });
  const [target] = server.pageModules();
  const get = server.routes["admin/kinds/get"];
  const held = Promise.withResolvers<FakeReply<"admin/kinds/get">>();
  let isBroken = true;

  if (target === undefined) throw new Error("ページモジュールがありません");

  renderApp({
    path: "/page-modules/" + target.id,
    routes: {
      ...server.routes,
      "admin/kinds/get": wrapFakeRoute(get, async () =>
        isBroken
          ? { error: "INTERNAL_SERVER_ERROR", defined: false }
          : held.promise,
      ),
    },
  });
  await screen.findByRole("alert", {}, { timeout: 5000 });
  isBroken = false;
  await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));

  expect(
    screen
      .getByRole("button", { name: "ページモジュールを削除" })
      .hasAttribute("disabled"),
  ).toBe(true);

  held.resolve(get({ name: kind.name }));

  expect(
    await screen.findByRole("textbox", { name: /タイトル/v }),
  ).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
}, 10000);
test("編集するページモジュールを読み込めないときは失敗を知らせる", async () => {
  renderApp({
    path: "/page-modules/019affff-0000-7000-8000-000000000001",
    routes: {
      ...session,
      "admin/pageModules/get": () => ({
        error: "INTERNAL_SERVER_ERROR",
        defined: false,
      }),
    },
  });
  expect(
    await screen.findByRole(
      "heading",
      { level: 2, name: "ページモジュールを読み込めませんでした" },
      { timeout: 5000 },
    ),
  ).toBeDefined();
  expect(screen.getByRole("button", { name: "もう一度試す" })).toBeDefined();
}, 10000);

test("ほかの画面から戻ると、前に読んだ値ではなく、読み直したページモジュールでフォームを作る", async () => {
  let title = "前のタイトル";

  const { history } = renderApp({
    path: "/page-modules/" + page.id,
    routes: {
      ...session,
      "admin/kinds/get": () => ({ output: kind }),
      "admin/pageModules/get": () => ({ output: { ...page, title } }),
    },
  });

  expect(
    (await screen.findByRole<HTMLInputElement>("textbox", { name: "タイトル" }))
      .value,
  ).toBe("前のタイトル");
  history.push("/");
  await screen.findByRole("heading", { name: "ホーム" });
  title = "ほかのタブで直したタイトル";
  history.push("/page-modules/" + page.id);

  expect(
    (await screen.findByRole<HTMLInputElement>("textbox", { name: "タイトル" }))
      .value,
  ).toBe("ほかのタブで直したタイトル");
});

test("保存した直後にほかの画面へ移って戻っても、保存した値でフォームを作る", async () => {
  const user = userEvent.setup();

  const server = createPageModuleRoutes({
    kinds: [{ name: "page", label: "基本のページ", fields: [] }],
    pageModules: [{ kind: "page", slug: "about", title: "Original" }],
  });

  const [stored] = server.pageModules();

  const { history } = renderApp({
    path: "/page-modules/" + String(stored?.id),
    routes: server.routes,
  });

  const title = await screen.findByRole("textbox", { name: "タイトル" });

  await user.clear(title);
  await user.type(title, "New title");
  await clickSave(user);
  await confirmSave();
  await screen.findByText("ページモジュールを更新しました");
  history.push("/");
  await screen.findByRole("heading", { name: "ホーム" });
  history.push("/page-modules/" + String(stored?.id));

  expect(
    (await screen.findByRole<HTMLInputElement>("textbox", { name: "タイトル" }))
      .value,
  ).toBe("New title");
});

test("保存の応答を待つ間に画面を離れたら、届いた応答を残さず、開き直したときに読み直す", async () => {
  const user = userEvent.setup();
  const saving = Promise.withResolvers<undefined>();
  const reloading = Promise.withResolvers<undefined>();

  const server = createPageModuleRoutes({
    kinds: [{ name: "page", label: "基本のページ", fields: [] }],
    pageModules: [{ kind: "page", slug: "about", title: "Original" }],
  });

  const [stored] = server.pageModules();
  const id = String(stored?.id);
  const update = server.routes["admin/pageModules/update"];
  const get = server.routes["admin/pageModules/get"];
  let gets = 0;

  const { history } = renderApp({
    path: "/page-modules/" + id,
    routes: {
      ...server.routes,
      "admin/pageModules/get": async (input) => {
        gets += 1;

        if (gets > 1) await reloading.promise;

        return get(input);
      },
      "admin/pageModules/update": async (input) => {
        await saving.promise;

        return update(input);
      },
    },
  });

  const title = await screen.findByRole("textbox", { name: "タイトル" });

  await user.clear(title);
  await user.type(title, "Saved");
  await clickSave(user);
  await confirmSave();
  history.push("/");
  await user.click(
    within(
      await screen.findByRole("dialog", {
        name: "保存していない変更があります",
      }),
    ).getByRole("button", { name: "変更を破棄" }),
  );
  await screen.findByRole("heading", { name: "ホーム" });
  saving.resolve(undefined);
  await waitFor(() => {
    expect(server.pageModules()[0]?.title).toBe("Saved");
  });
  update({ id, slug: "about", title: "Other tab", content: {} });
  history.push("/page-modules/" + id);
  await waitFor(() => {
    expect(gets).toBe(2);
  });
  reloading.resolve(undefined);

  expect(
    (await screen.findByRole<HTMLInputElement>("textbox", { name: "タイトル" }))
      .value,
  ).toBe("Other tab");
});
