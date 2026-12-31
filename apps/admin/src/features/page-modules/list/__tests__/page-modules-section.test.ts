import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, spyOn, test } from "bun:test";

import * as itemModule from "../page-module-item";
import * as sectionModule from "../page-modules-section";

import { type FakeReply, wrapFakeRoute } from "@/testing/create-fake-api";
import {
  createPageModuleRoutes,
  type FakePageModuleState,
} from "@/testing/fake-routes/create-page-module-routes";
import { confirmPublication } from "@/testing/forms/confirm-publication";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const REFRESH_FAILURE = "最新のコンテンツを取得できませんでした";
const OFFLINE = { error: "INTERNAL_SERVER_ERROR", defined: false } as const;
const KINDS = [{ name: "page", label: "基本のページ", fields: [] }];

const STATE: FakePageModuleState = {
  kinds: KINDS,
  pageModules: [
    { kind: "page", slug: "about", title: "About", published: true },
    { kind: "page", slug: "colophon", title: "Colophon" },
    { kind: "legacy", slug: "contact", title: "連絡先" },
  ],
};

const setUp = (state: FakePageModuleState = STATE) => {
  const server = createPageModuleRoutes(state);
  const app = renderApp({ path: "/page-modules", routes: server.routes });

  return { server, ...app };
};

const main = () => within(screen.getByRole("main"));

const cardTitles = (): (string | null)[] =>
  main()
    .getAllByRole("listitem")
    .map((card) => within(card).getByRole("link").textContent);

const findCard = async (title: string): Promise<HTMLElement> => {
  await screen.findByRole("link", { name: title });

  const card = main()
    .getAllByRole("listitem")
    .find((item) => within(item).queryByRole("link", { name: title }) !== null);

  if (card === undefined) {
    throw new Error(`「${title}」のカードが無い`);
  }

  return card;
};

const menuButton = (title: string): HTMLElement =>
  screen.getByRole("button", { name: `「${title}」の操作` });

const chooseAction = async (title: string, action: string): Promise<void> => {
  await findCard(title);
  await userEvent.click(menuButton(title));
  await userEvent.click(await screen.findByRole("menuitem", { name: action }));
};

const changePublication = async (
  title: string,
  action: "公開する" | "非公開にする",
): Promise<void> => {
  await chooseAction(title, action);
  await confirmPublication(action);
};

describe("PageModulesSection", () => {
  test("1件だけの種類は見出し無しで先に出し、2件以上ある種類は、種類の見出しの下に server が返す順で並べる", async () => {
    setUp();
    await findCard("About");

    const section = within(
      screen.getByRole("region", { name: "基本のページ" }),
    );

    expect(cardTitles()).toEqual(["連絡先", "About", "Colophon"]);
    expect(main().getAllByRole("heading", { level: 2 })).toHaveLength(1);
    expect(
      section.getAllByRole("link").map(({ textContent }) => textContent),
    ).toEqual(["About", "Colophon"]);
  });

  test("カードには、1件だけの種類なら種類のラベルを、見出しの下なら slug を、最終更新日時と一緒に出す", async () => {
    setUp({
      ...STATE,
      pageModules: [
        { kind: "page", slug: "about", title: "About" },
        { kind: "legacy", slug: "notes", title: "手記" },
        { kind: "legacy", slug: "tech", title: "技術のメモ" },
      ],
    });

    const about = within(await findCard("About"));
    const note = within(await findCard("手記"));

    expect(about.getByText("基本のページ")).toBeDefined();
    expect(about.getByText(/^・.+月.+日$/v)).toBeDefined();
    expect(note.getByText("notes")).toBeDefined();
    expect(note.getByText(/^・.+月.+日$/v)).toBeDefined();
  });

  test("種類の一覧に無い種類は、ラベルの代わりに種類の名前を出す", async () => {
    setUp({ ...STATE, kinds: [] });

    expect(within(await findCard("連絡先")).getByText("legacy")).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 2, name: "page" }),
    ).toBeDefined();
  });

  test("公開していないページモジュールにだけ、非公開と出す", async () => {
    setUp();

    expect(within(await findCard("About")).queryByText("非公開")).toBeNull();
    expect(
      within(await findCard("Colophon")).getByText("非公開"),
    ).toBeDefined();
  });

  test("種類の見出しの「追加」から、その種類を選んだ作成の画面を開く", async () => {
    const { history } = setUp();

    await findCard("About");
    await userEvent.click(
      screen.getByRole("button", { name: "基本のページを追加" }),
    );

    expect(
      await screen.findByRole("textbox", { name: /タイトル/v }),
    ).toBeDefined();
    expect(history.location.href).toBe("/page-modules/new?kind=page");
  });

  test("ページモジュールが無ければ、まだ無いことを出す", async () => {
    setUp({ kinds: KINDS, pageModules: [] });

    expect(
      await screen.findByRole("heading", {
        name: "ページモジュールはまだありません",
      }),
    ).toBeDefined();
    expect(main().queryByRole("list")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "新しいページモジュール" }),
    );
    expect(
      await screen.findByRole("button", { name: "基本のページ" }),
    ).toBeDefined();
  });

  test.each(["読み込み中", "読み込み失敗"] as const)(
    "ページモジュールの一覧が%sでも、作成ボタンから種類を選べる",
    async (state) => {
      const server = createPageModuleRoutes(STATE);
      const held = Promise.withResolvers<FakeReply<"admin/pageModules/list">>();

      if (state === "読み込み失敗") {
        held.resolve({ error: "INTERNAL_SERVER_ERROR", defined: false });
      }

      renderApp({
        path: "/page-modules",
        routes: {
          ...server.routes,
          "admin/pageModules/list": () => held.promise,
        },
      });

      if (state === "読み込み失敗") {
        await screen.findByRole("alert", {}, { timeout: 5000 });
      } else await screen.findByText("読み込んでいます");

      await userEvent.click(
        screen.getByRole("button", { name: "新しいページモジュール" }),
      );
      expect(
        await screen.findByRole("button", { name: "基本のページ" }),
      ).toBeDefined();
      held.resolve({ output: { pageModules: [] } });
    },
  );

  test("一覧も種類も読み込めなければ、知らせ、もう一度試すと、両方を取り直して一覧を出す", async () => {
    const server = createPageModuleRoutes(STATE);

    const { "admin/pageModules/list": list, "admin/kinds/list": kinds } =
      server.routes;

    let isBroken = true;

    renderApp({
      path: "/page-modules",
      routes: {
        ...server.routes,
        "admin/pageModules/list": wrapFakeRoute(list, (input) =>
          isBroken
            ? { error: "INTERNAL_SERVER_ERROR", defined: false }
            : list(input),
        ),
        "admin/kinds/list": wrapFakeRoute(kinds, (input) =>
          isBroken
            ? { error: "INTERNAL_SERVER_ERROR", defined: false }
            : kinds(input),
        ),
      },
    });

    const alert = await screen.findByRole("alert", {}, { timeout: 5000 });

    expect(
      within(alert).getByRole("heading", {
        level: 2,
        name: "ページモジュールを読み込めませんでした",
      }),
    ).toBeDefined();

    isBroken = false;
    await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));

    await findCard("About");
    expect(
      screen.getByRole("heading", { level: 2, name: "基本のページ" }),
    ).toBeDefined();
  });

  test("両方を取り直したとき、種類の一覧が届くまで一覧を出さず、ページモジュールが先に失敗してもボタンを送信中のままにする", async () => {
    const server = createPageModuleRoutes(STATE);

    const { "admin/pageModules/list": list, "admin/kinds/list": kinds } =
      server.routes;

    let arePagesBroken = true;
    let kindsReply = Promise.withResolvers<FakeReply<"admin/kinds/list">>();
    let areKindsHeld = false;

    const { calls } = renderApp({
      path: "/page-modules",
      routes: {
        ...server.routes,
        "admin/pageModules/list": wrapFakeRoute(list, (input) =>
          arePagesBroken
            ? { error: "INTERNAL_SERVER_ERROR", defined: false }
            : list(input),
        ),
        "admin/kinds/list": wrapFakeRoute(kinds, async () =>
          areKindsHeld
            ? kindsReply.promise
            : { error: "INTERNAL_SERVER_ERROR", defined: false },
        ),
      },
    });

    await screen.findByRole("alert", {}, { timeout: 5000 });
    areKindsHeld = true;
    await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
    await waitFor(
      () => {
        expect(
          calls.filter((call) => call === "admin/pageModules/list"),
        ).toHaveLength(6);
      },
      { timeout: 5000 },
    );

    expect(
      within(screen.getByRole("button", { name: /もう一度試す/v })).getByRole(
        "progressbar",
      ),
    ).toBeDefined();

    kindsReply.resolve({ error: "INTERNAL_SERVER_ERROR", defined: false });
    await screen.findByText("まだ読み込めません", {}, { timeout: 5000 });
    arePagesBroken = false;
    kindsReply = Promise.withResolvers<FakeReply<"admin/kinds/list">>();
    await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));

    expect(await screen.findByText("読み込んでいます")).toBeDefined();
    expect(main().queryByRole("listitem")).toBeNull();

    kindsReply.resolve(kinds(undefined));

    await findCard("About");
    expect(
      screen.getByRole("heading", { level: 2, name: "基本のページ" }),
    ).toBeDefined();
  }, 20000);

  test("メニューから公開と非公開を切り替え、結果を Toast で知らせる", async () => {
    const { server } = setUp();

    await changePublication("Colophon", "公開する");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「Colophon」を公開しました",
    );
    expect(within(await findCard("Colophon")).queryByText("非公開")).toBeNull();
    expect(server.pageModules().map(({ published }) => published)).toEqual([
      true,
      true,
      false,
    ]);

    await changePublication("Colophon", "非公開にする");

    expect(
      await screen.findByText("「Colophon」を非公開にしました"),
    ).toBeDefined();
    expect(
      within(await findCard("Colophon")).getByText("非公開"),
    ).toBeDefined();
  });

  test("切り替えのリクエストを送信している間は、操作のボタンを送信中にして focus を残し、メニューを開かせない", async () => {
    const { server, calls } = setUp();

    const held =
      Promise.withResolvers<FakeReply<"admin/pageModules/publish">>();

    server.replyNext("admin/pageModules/publish", () => held.promise);
    await changePublication("Colophon", "公開する");

    const button = await within(await findCard("Colophon")).findByRole(
      "button",
    );

    await within(button).findByRole("progressbar", { name: "処理中" });
    await waitFor(() => {
      expect(document.activeElement).toBe(button);
    });
    await userEvent.click(button);

    expect(screen.queryByRole("menu")).toBeNull();
    expect(
      calls.filter((call) => call === "admin/pageModules/publish"),
    ).toHaveLength(1);

    held.resolve({ error: "INTERNAL_SERVER_ERROR", defined: false });
    await screen.findByRole("alert");
  });

  test("ほかで消えたページモジュールの公開を切り替えると、一覧を取り直して知らせる", async () => {
    const { server } = setUp();
    await findCard("About");
    const [page] = server.pageModules();

    server.routes["admin/pageModules/delete"]({ id: page?.id ?? "" });
    await changePublication("About", "非公開にする");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「About」はもうありません。一覧を再読み込みしました。",
    );
    expect(cardTitles()).toEqual(["Colophon", "連絡先"]);
    expect(main().queryByRole("heading", { level: 2 })).toBeNull();
  });

  test("公開状態を変えられなければ Toast で知らせ、送り直して成功したら、失敗の Toast を残さない", async () => {
    const { server } = setUp();
    await findCard("About");

    server.replyNext("admin/pageModules/unpublish", () => OFFLINE);
    await changePublication("About", "非公開にする");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「About」の公開状態を変更できませんでした。もう一度試してください。",
    );

    await changePublication("About", "非公開にする");
    await screen.findByText("「About」を非公開にしました");

    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  test("変えてから応答だけが失敗しても、一覧を取り直して server の状態を出す", async () => {
    const { server } = setUp();
    await findCard("About");
    const [about] = server.pageModules();

    server.replyNext("admin/pageModules/unpublish", () => {
      server.routes["admin/pageModules/unpublish"]({ id: about?.id ?? "" });

      return OFFLINE;
    });
    await changePublication("About", "非公開にする");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「About」の公開状態を変更できませんでした。もう一度試してください。",
    );
    expect(
      await within(await findCard("About")).findByText("非公開"),
    ).toBeDefined();
  });
});

test("メニューを開いても、公開状態の変更を送って一覧に反映しても、ほかのカードを再レンダリングしない", async () => {
  using item = spyOn(itemModule.PageModuleItem, "type");
  const { server } = setUp();
  const held = Promise.withResolvers<undefined>();
  await findCard("About");

  const rendersOf = (titles: readonly string[]): number =>
    item.mock.calls.filter(([props]) => titles.includes(props.pageModule.title))
      .length;

  const before = rendersOf(["About", "連絡先"]);
  expect(before).toBeGreaterThan(0);

  const [, colophon] = server.pageModules();
  server.replyNext("admin/pageModules/publish", async () => {
    await held.promise;

    return server.routes["admin/pageModules/publish"]({
      id: colophon?.id ?? "",
    });
  });
  await changePublication("Colophon", "公開する");
  await screen.findByRole("progressbar", { name: "処理中" });
  expect(rendersOf(["About", "連絡先"])).toBe(before);

  held.resolve(undefined);
  await screen.findByText("「Colophon」を公開しました");
  expect(within(await findCard("Colophon")).queryByText("非公開")).toBeNull();
  expect(rendersOf(["About", "連絡先"])).toBe(before);
});

test("取り直せなかった一覧をやり直している間は、一覧もカードも再レンダリングしない", async () => {
  using section = spyOn(sectionModule, "PageModulesSection");
  using item = spyOn(itemModule.PageModuleItem, "type");
  const { server, queryClient } = setUp();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  await findCard("About");
  server.replyNext("admin/pageModules/list", () => OFFLINE);
  await act(async () => {
    await queryClient.refetchQueries();
  });
  await screen.findByText(REFRESH_FAILURE);

  const renders = () => [section.mock.calls.length, item.mock.calls.length];
  const before = renders();
  expect(before.every((count) => count > 0)).toBe(true);

  const held = Promise.withResolvers<FakeReply<"admin/pageModules/list">>();
  server.replyNext("admin/pageModules/list", () => held.promise);
  await userEvent.click(screen.getByText("もう一度試す"));
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(1);
  });
  expect(renders()).toEqual(before);

  held.resolve({ output: { pageModules: [] } });
  await screen.findByText("ページモジュールはまだありません");
  expect(screen.queryByText(REFRESH_FAILURE)).toBeNull();
});
