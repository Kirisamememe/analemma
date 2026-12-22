import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, spyOn, test } from "bun:test";

import * as rowModule from "../page-module-row";
import * as sectionModule from "../page-modules-section";

import { type FakeReply, wrapFakeRoute } from "@/testing/create-fake-api";
import {
  createPageModuleRoutes,
  type FakePageModuleState,
} from "@/testing/fake-routes/create-page-module-routes";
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

const rows = (): HTMLElement[] =>
  within(screen.getByRole("main")).getAllByRole("listitem");

const expectRowOrder = (titles: readonly string[]): void => {
  const editButtons = within(screen.getByRole("main")).getAllByRole("button", {
    name: /^「.+」を編集$/v,
  });

  expect(editButtons).toHaveLength(titles.length);

  for (const [index, title] of titles.entries()) {
    expect(editButtons[index]).toBe(
      screen.getByRole("button", { name: `「${title}」を編集` }),
    );
  }
};

const findRow = async (title: string): Promise<HTMLElement> =>
  waitFor(() => {
    const row = rows().find((item) => within(item).queryByText(title) !== null);

    if (row === undefined) {
      throw new Error(`「${title}」の行がまだ無い`);
    }

    return row;
  });

describe("PageModulesSection", () => {
  test("作った順に、タイトル・公開状態・slug・種類のラベル・更新日時を出す", async () => {
    setUp();

    const about = await findRow("About");

    expect(
      within(within(screen.getByRole("main")).getByRole("list")).queryByRole(
        "button",
        { name: "新しいページモジュール" },
      ),
    ).toBeNull();
    expectRowOrder(["About", "Colophon", "連絡先"]);
    expect(within(about).getByText("公開中")).toBeDefined();
    expect(within(about).getByText(/^about・基本のページ・.+ に更新$/v));
    expect(within(await findRow("Colophon")).getByText("非公開")).toBeDefined();
    expect(
      within(await findRow("連絡先")).getByText(/^contact・legacy・/v),
    ).toBeDefined();
  });

  test("ページモジュールが無ければ、まだ無いことを出す", async () => {
    setUp({ kinds: KINDS, pageModules: [] });

    expect(
      await screen.findByRole("heading", {
        name: "ページモジュールはまだありません",
      }),
    ).toBeDefined();
    expect(within(screen.getByRole("main")).queryByRole("list")).toBeNull();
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

    expect(
      within(await findRow("About")).getByText(/基本のページ/v),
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
    await screen.findByText("まだ読み込めません。", {}, { timeout: 5000 });
    arePagesBroken = false;
    kindsReply = Promise.withResolvers<FakeReply<"admin/kinds/list">>();
    await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));

    expect(await screen.findByText("読み込んでいます")).toBeDefined();
    expect(within(screen.getByRole("main")).queryByRole("listitem")).toBeNull();

    kindsReply.resolve(kinds(undefined));

    expect(
      within(await findRow("About")).getByText(/基本のページ/v),
    ).toBeDefined();
  }, 20000);

  test("編集と公開の切り替えのボタンは、見える文言をそのままに、タイトルでページを見分けられる", async () => {
    setUp();

    const about = within(await findRow("About"));
    const colophon = within(await findRow("Colophon"));

    expect(
      about.getByRole("button", { name: "「About」を編集" }).textContent,
    ).toBe("編集");
    expect(
      colophon.getByRole("button", { name: "「Colophon」を編集" }).textContent,
    ).toBe("編集");
    expect(
      about.getByRole("button", { name: "「About」を非公開にする" })
        .textContent,
    ).toBe("非公開にする");
    expect(
      colophon.getByRole("button", { name: "「Colophon」を公開する" })
        .textContent,
    ).toBe("公開する");
  });

  test("公開と非公開を切り替え、結果を Toast で知らせる", async () => {
    const { server } = setUp();

    await userEvent.click(
      within(await findRow("Colophon")).getByRole("button", {
        name: "「Colophon」を公開する",
      }),
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「Colophon」を公開しました。",
    );
    expect(
      within(await findRow("Colophon")).getByRole("button", {
        name: "「Colophon」を非公開にする",
      }).textContent,
    ).toBe("非公開にする");
    expect(server.pageModules().map(({ published }) => published)).toEqual([
      true,
      true,
      false,
    ]);
  });

  test("ほかで消えたページの公開を切り替えると、一覧を取り直して知らせる", async () => {
    const { server } = setUp();
    const about = await findRow("About");
    const [page] = server.pageModules();

    server.routes["admin/pageModules/delete"]({ id: page?.id ?? "" });
    await userEvent.click(
      within(about).getByRole("button", { name: "「About」を非公開にする" }),
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「About」はもうありません。一覧を読み込み直しました。",
    );
    expectRowOrder(["Colophon", "連絡先"]);
  });

  test("公開状態を変えられなければ、Toast で知らせる", async () => {
    const { server } = setUp();

    server.replyNext("admin/pageModules/unpublish", () => ({
      error: "INTERNAL_SERVER_ERROR",
      defined: false,
    }));
    await userEvent.click(
      within(await findRow("About")).getByRole("button", {
        name: "「About」を非公開にする",
      }),
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「About」の公開状態を変えられませんでした。もう一度試してください。",
    );
  });

  test("変えてから応答だけが失敗しても、一覧を取り直して server の状態を出す", async () => {
    const { server } = setUp();
    const [about] = server.pageModules();

    server.replyNext("admin/pageModules/unpublish", () => {
      server.routes["admin/pageModules/unpublish"]({ id: about?.id ?? "" });

      return { error: "INTERNAL_SERVER_ERROR", defined: false };
    });
    await userEvent.click(
      within(await findRow("About")).getByRole("button", {
        name: "「About」を非公開にする",
      }),
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "「About」の公開状態を変えられませんでした。もう一度試してください。",
    );
    expect(
      await within(await findRow("About")).findByRole("button", {
        name: "「About」を公開する",
      }),
    ).toBeDefined();
  });
});

test("取り直せなかった一覧をやり直している間は、一覧も行も再レンダリングしない", async () => {
  using section = spyOn(sectionModule, "PageModulesSection");
  using row = spyOn(rowModule, "PageModuleRow");
  const { server, queryClient } = setUp();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  await findRow("About");
  server.replyNext("admin/pageModules/list", () => OFFLINE);
  await act(async () => {
    await queryClient.refetchQueries();
  });
  await screen.findByText(REFRESH_FAILURE);

  const renders = () => [section.mock.calls.length, row.mock.calls.length];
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
