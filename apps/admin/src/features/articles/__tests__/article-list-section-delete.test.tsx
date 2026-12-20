import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { createRef, type ReactNode } from "react";

import { ArticleListSection } from "../article-list-section";
import * as rows from "../ui/row/article-row";

import type { FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const NOTES = { id: "019c0000-0000-7000-8000-0000000000a1", name: "手記" };

const hrefOf = (id: string) => `/articles/${id}`;
const noop = () => undefined;

const createServer = () =>
  createArticleRoutes({
    articles: [
      {
        title: "冬至の夜",
        datetime: "2026-12-21T12:00:00Z",
        status: "published",
        tags: [NOTES],
      },
      {
        title: "書きかけの案",
        datetime: "2026-11-01T12:00:00Z",
        status: "unpublished",
      },
      {
        title: "春の川",
        datetime: "2025-03-01T12:00:00Z",
        status: "published",
      },
      { title: "朝の散歩", datetime: "2026-10-01T12:00:00Z" },
    ],
    pinned: [NOTES.id],
  });

const List = (): ReactNode => (
  <ArticleListSection
    allRef={createRef()}
    hrefOf={hrefOf}
    options={{}}
    onChange={noop}
  />
);

const setUp = async (routes: FakeRoutes) => {
  const app = createTestApp({ path: "/", routes });
  await app.router.load();

  return { calls: app.calls, wrapper: withAppProviders(app) };
};

const confirmDelete = async (title: string) => {
  await choose(title, "削除");
  await userEvent.click(
    within(await screen.findByRole("dialog")).getByRole("button", {
      name: "削除",
    }),
  );
};

const choose = async (title: string, action: string) => {
  await userEvent.click(
    await screen.findByRole("button", { name: `「${title}」の操作` }),
  );
  await userEvent.click(screen.getByRole("menuitem", { name: action }));
};

const articleCalls = (calls: readonly string[]) =>
  calls.filter((path) => path.startsWith("admin/articles")).toSorted();

describe("記事の一覧での削除", () => {
  test("メニューから削除を選ぶと確かめ、キャンセルでは消さず、削除で行を外して知らせる", async () => {
    const { calls, wrapper } = await setUp(createServer().routes);

    render(<List />, { wrapper });
    await choose("書きかけの案", "削除");

    const dialog = await screen.findByRole("dialog", {
      name: "「書きかけの案」を削除しますか?",
    });

    expect(
      within(dialog).getByText("削除した記事は元に戻せません。"),
    ).toBeDefined();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "キャンセル" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(screen.getByRole("link", { name: "書きかけの案" })).toBeDefined();

    await confirmDelete("書きかけの案");
    await screen.findByText("「書きかけの案」を削除しました。");

    expect(screen.queryByRole("link", { name: "書きかけの案" })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(articleCalls(calls)).toEqual([
      "admin/articles/delete",
      "admin/articles/list",
    ]);
  });

  test("公開中の記事の削除を確かめるときは、公開サイトからも見えなくなることを知らせる", async () => {
    render(<List />, await setUp(createServer().routes));
    await choose("冬至の夜", "削除");

    expect(
      within(await screen.findByRole("dialog")).getByText(
        "削除した記事は元に戻せません。公開サイトからも見えなくなります。",
      ),
    ).toBeDefined();
  });

  test("削除に失敗したら知らせ、確かめを開いたまま行を残す", async () => {
    const { routes } = createServer();

    render(
      <List />,
      await setUp({ ...routes, "admin/articles/delete": () => failedReply() }),
    );
    await confirmDelete("冬至の夜");

    await screen.findByText(
      "「冬至の夜」を削除できませんでした。もう一度試してください。",
    );

    expect(screen.getByRole("dialog")).toBeDefined();
    expect(screen.getByRole("link", { name: "冬至の夜" })).toBeDefined();
  });

  test("記事を削除すると、次の行(末尾なら前)のリンクへ focus を移す", async () => {
    render(<List />, await setUp(createServer().routes));

    await confirmDelete("書きかけの案");
    await screen.findByText("「書きかけの案」を削除しました。");
    await waitFor(() => {
      expect(
        document.activeElement === screen.getByRole("link", { name: "春の川" }),
      ).toBe(true);
    });

    await confirmDelete("春の川");
    await screen.findByText("「春の川」を削除しました。");
    await waitFor(() => {
      expect(
        document.activeElement ===
          screen.getByRole("link", { name: "冬至の夜" }),
      ).toBe(true);
    });
  });

  test("1行の削除を確かめている間も、送っている間も、行を外した後も、ほかの行を再レンダリングしない", async () => {
    using row = spyOn(rows.ArticleRow, "type");
    const { routes } = createServer();
    const sent = Promise.withResolvers<undefined>();

    const { wrapper } = await setUp({
      ...routes,
      "admin/articles/delete": async (input) => {
        await sent.promise;

        return routes["admin/articles/delete"](input);
      },
    });

    render(<List />, { wrapper });
    await screen.findByRole("link", { name: "書きかけの案" });

    const others = () =>
      row.mock.calls.filter(([props]) => props.article.title !== "書きかけの案")
        .length;

    const calls = others();

    await confirmDelete("書きかけの案");
    await within(screen.getByRole("dialog")).findByRole("progressbar", {
      name: "処理中",
    });

    expect(others()).toBe(calls);

    sent.resolve(undefined);
    await screen.findByText("「書きかけの案」を削除しました。");

    expect(screen.queryByRole("link", { name: "書きかけの案" })).toBeNull();
    expect(others()).toBe(calls);
  });

  test("削除に失敗した後、同じ確かめから送り直して削除できる", async () => {
    const { routes } = createServer();
    let failing = true;

    const { calls, wrapper } = await setUp({
      ...routes,
      "admin/articles/delete": (input) => {
        if (failing) {
          failing = false;

          return failedReply();
        }

        return routes["admin/articles/delete"](input);
      },
    });

    render(<List />, { wrapper });
    await confirmDelete("春の川");

    const failure =
      "「春の川」を削除できませんでした。もう一度試してください。";

    await screen.findByText(failure);
    await waitFor(() => {
      expect(articleCalls(calls)).toEqual([
        "admin/articles/delete",
        "admin/articles/list",
        "admin/articles/list",
      ]);
    });

    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "削除" }),
    );
    await screen.findByText("「春の川」を削除しました。");

    expect(screen.queryByText(failure)).toBeNull();
    expect(screen.queryByRole("link", { name: "春の川" })).toBeNull();
  });

  test("もう無い記事の削除を知って一覧を取り直している間も、別の記事の確かめは押せる", async () => {
    const { routes } = createServer();
    const refetched = Promise.withResolvers<undefined>();
    let listed = 0;

    const { wrapper } = await setUp({
      ...routes,
      "admin/articles/list": async () => {
        listed += 1;

        if (listed > 1) await refetched.promise;

        return routes["admin/articles/list"]();
      },
      "admin/articles/delete": () => ({ error: "NOT_FOUND" }),
    });

    render(<List />, { wrapper });
    await confirmDelete("書きかけの案");
    await waitFor(() => {
      expect(listed).toBe(2);
    });

    await choose("春の川", "削除");

    const dialog = await screen.findByRole("dialog", {
      name: "「春の川」を削除しますか?",
    });

    expect(within(dialog).queryByRole("progressbar")).toBeNull();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "キャンセル" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    refetched.resolve(undefined);
    await screen.findByText(
      "「書きかけの案」はもうありません。一覧を読み込み直しました。",
    );
  });
});
