import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as shelves from "../ui/drafts/draft-shelf";
import * as rows from "../ui/row/article-row";

import * as filterPopovers from "@/components/list-filters/filter-popover";
import * as tagChoices from "@/components/list-filters/ui/tag-choice";
import { tagsQueryKey } from "@/queries/tags-query";
import type { FakeReply } from "@/testing/create-fake-api";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const SEA = { id: "019d0000-0000-7000-8000-00000000000a", name: "海" };
const SKY = { id: "019d0000-0000-7000-8000-00000000000b", name: "空" };

const createServer = () =>
  createArticleRoutes({
    articles: [
      { title: "Idea", datetime: "2026-12-01T12:00:00Z" },
      {
        title: "Winter",
        datetime: "2026-11-01T12:00:00Z",
        status: "published",
        tags: [SEA],
      },
      {
        title: "Autumn",
        datetime: "2026-10-01T12:00:00Z",
        publishedAt: "2026-12-02T12:00:00Z",
        status: "unpublished",
        tags: [SKY],
      },
    ],
  });

// ---------------------------------------------
// 再レンダリングの期待
// ---------------------------------------------

test("並び順を選び直すと記事を並べ直し、下書きの棚と絞り込み Popover は再レンダリングしない", async () => {
  const user = userEvent.setup();
  using shelf = spyOn(shelves, "DraftShelf");
  using popover = spyOn(filterPopovers, "FilterPopover");

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Idea" });
  await screen.findByRole("link", { name: "Winter" });
  const before = [shelf.mock.calls.length, popover.mock.calls.length];

  expect(before[0]).toBeGreaterThan(0);
  expect(before[1]).toBeGreaterThan(0);

  await user.click(screen.getByRole("radio", { name: "公開順" }));
  await screen.findByRole("radio", { name: "公開順", checked: true });

  const titles = screen
    .getAllByRole("link")
    .map((link) => link.textContent)
    .filter((title) => title === "Winter" || title === "Autumn");

  expect(titles).toEqual(["Autumn", "Winter"]);
  expect([shelf.mock.calls.length, popover.mock.calls.length]).toEqual(before);
});

test("「記事を書く」を送っている間、下書きの棚と記事の行を再レンダリングせず、作れたら編集の画面を開く", async () => {
  const user = userEvent.setup();
  using shelf = spyOn(shelves, "DraftShelf");
  using row = spyOn(rows.ArticleRow, "type");
  const { routes } = createServer();
  const reply = Promise.withResolvers<undefined>();

  const { history, calls } = renderApp({
    path: "/articles",
    routes: {
      ...routes,
      "admin/articles/create": async (input) => {
        await reply.promise;

        return routes["admin/articles/create"](input);
      },
    },
  });

  await screen.findByRole("link", { name: "Idea" });
  await screen.findByRole("link", { name: "Winter" });
  const before = [shelf.mock.calls.length, row.mock.calls.length];

  await user.click(screen.getByRole("button", { name: "記事を書く" }));
  await waitFor(() => {
    expect(calls).toContain("admin/articles/create");
  });

  expect([shelf.mock.calls.length, row.mock.calls.length]).toEqual(before);

  reply.resolve(undefined);

  await waitFor(() => {
    expect(history.location.pathname).toMatch(/^\/articles\/[\da-f\-]{36}$/v);
  });
});

test("「記事を書く」の応答の前に一覧を離れたら、作れても、移った先の画面から動かさない", async () => {
  const user = userEvent.setup();
  const { routes } = createServer();
  const reply = Promise.withResolvers<undefined>();

  const { history, queryClient } = renderApp({
    path: "/articles",
    routes: {
      ...routes,
      "admin/articles/create": async (input) => {
        await reply.promise;

        return routes["admin/articles/create"](input);
      },
    },
  });

  await user.click(await screen.findByRole("button", { name: "記事を書く" }));
  await user.click(await screen.findByRole("link", { name: "Winter" }));
  const opened = history.location.pathname;

  reply.resolve(undefined);

  await waitFor(() => {
    expect(queryClient.isMutating()).toBe(0);
  });

  expect(opened).toMatch(/^\/articles\/[\da-f\-]{36}$/v);
  expect(history.location.pathname).toBe(opened);
});

test("タグを選ぶと記事を絞り込み、ほかのタグのチップ・下書きの棚・残る記事の行を再レンダリングしない", async () => {
  const user = userEvent.setup();
  using shelf = spyOn(shelves, "DraftShelf");
  using chip = spyOn(tagChoices, "TagChoice");
  using row = spyOn(rows.ArticleRow, "type");

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Autumn" });
  await screen.findByRole("button", { name: "空" });

  const skyChips = () =>
    chip.mock.calls.filter(([props]) => props.name === "空").length;

  const winterRows = () =>
    row.mock.calls.filter(([props]) => props.article.title === "Winter").length;

  const before = [shelf.mock.calls.length, skyChips(), winterRows()];

  expect(before[0]).toBeGreaterThan(0);
  expect(before[1]).toBeGreaterThan(0);
  expect(before[2]).toBeGreaterThan(0);

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("button", { name: "海", pressed: true });

  expect(screen.queryByRole("link", { name: "Autumn" })).toBeNull();
  expect(screen.getByRole("link", { name: "Winter" })).toBeDefined();
  expect([shelf.mock.calls.length, skyChips(), winterRows()]).toEqual(before);
});

test("状態で絞り込んでも、残る記事の行を再レンダリングしない", async () => {
  const user = userEvent.setup();
  using row = spyOn(rows.ArticleRow, "type");

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Winter" });

  const winterRows = () =>
    row.mock.calls.filter(([props]) => props.article.title === "Winter").length;

  const before = winterRows();

  expect(before).toBeGreaterThan(0);

  await user.click(screen.getByRole("button", { name: /^絞り込みの条件/v }));
  await user.click(await screen.findByRole("checkbox", { name: "公開中 1件" }));

  await waitFor(() => {
    expect(screen.queryByRole("link", { name: "Autumn" })).toBeNull();
  });
  expect(winterRows()).toBe(before);
});

// ---------------------------------------------
// 絞り込み・focus・失敗時の振る舞い
// ---------------------------------------------

test("絞り込みを解除すると、先頭の「すべて」チップへ focus を戻す", async () => {
  const user = userEvent.setup();

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Winter" });

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("button", { name: "海", pressed: true });

  await user.click(screen.getByRole("button", { name: /^絞り込みの条件/v }));
  await user.click(
    await screen.findByRole("button", { name: "絞り込みを解除" }),
  );

  const all = screen.getByRole("button", { name: "すべて" });

  await waitFor(() => {
    expect(document.activeElement === all).toBe(true);
  });
});

test("複数タグで一致条件を切り替えられ、「すべて」チップでは状態絞り込みを保ってタグだけを外せる", async () => {
  const user = userEvent.setup();

  const { routes } = createArticleRoutes({
    articles: [
      {
        title: "Both",
        datetime: "2026-12-01T12:00:00Z",
        status: "published",
        tags: [SEA, SKY],
      },
      {
        title: "SeaOnly",
        datetime: "2026-11-01T12:00:00Z",
        status: "published",
        tags: [SEA],
      },
      {
        title: "Hidden",
        datetime: "2026-10-01T12:00:00Z",
        status: "unpublished",
        tags: [SEA, SKY],
      },
    ],
  });

  renderApp({ path: "/articles", routes });
  await screen.findByRole("link", { name: "Both" });

  await user.click(screen.getByRole("button", { name: /^絞り込みの条件/v }));
  await user.click(await screen.findByRole("checkbox", { name: "公開中 2件" }));
  await user.keyboard("{Escape}");

  await user.click(screen.getByRole("button", { name: "海" }));
  await user.click(screen.getByRole("button", { name: "空" }));
  await user.click(screen.getByRole("button", { name: /^絞り込みの条件/v }));
  await user.click(
    await screen.findByRole("radio", { name: "すべて含む 1件" }),
  );

  await waitFor(() => {
    expect(screen.queryByRole("link", { name: "SeaOnly" })).toBeNull();
  });
  expect(screen.getByRole("link", { name: "Both" })).toBeDefined();
  await user.keyboard("{Escape}");

  await user.click(screen.getByRole("button", { name: "すべて" }));
  await screen.findByRole("link", { name: "SeaOnly" });
  expect(screen.queryByRole("link", { name: "Hidden" })).toBeNull();
});

/** タグのチップも、絞り込みの条件のボタンも、並び順も出ていないことを確かめる。 */
const expectNoBand = (): void => {
  expect(screen.queryByRole("button", { name: "すべて" })).toBeNull();
  expect(screen.queryByRole("button", { name: "タグ無し" })).toBeNull();
  expect(screen.queryByRole("button", { name: /^絞り込みの条件/v })).toBeNull();
  expect(screen.queryByRole("group", { name: "並べ替え" })).toBeNull();
};

test("記事を待つ間は帯の操作を出さず、タグが後から届くときは記事を先に出して帯はタグを待つ", async () => {
  const base = createServer().routes;

  const waiting = renderApp({
    path: "/articles",
    routes: {
      ...base,
      "admin/articles/list": () =>
        pendingReply<FakeReply<"admin/articles/list">>(),
    },
  });

  await screen.findByText("読み込んでいます");
  await waitFor(() => {
    expect(waiting.queryClient.getQueryData(tagsQueryKey())).toBeDefined();
  });
  expectNoBand();
  cleanup();

  const gate = Promise.withResolvers<undefined>();

  renderApp({
    path: "/articles",
    routes: {
      ...base,
      "admin/tags/list": async () => {
        await gate.promise;

        return base["admin/tags/list"]();
      },
    },
  });

  await screen.findByRole("link", { name: "Winter" });
  expectNoBand();
  gate.resolve(undefined);
  await screen.findByRole("button", { name: "海", description: "1件" });
  expect(
    screen.getByRole("button", { name: /^絞り込みの条件/v }).textContent,
  ).toBe("絞り込みの条件公開中 1非公開 1");
  expect(screen.getByRole("group", { name: "並べ替え" })).toBeDefined();
});

test("記事・下書き・タグの取得に失敗したら、それぞれの再試行で復帰できる", async () => {
  const user = userEvent.setup();
  const base = createServer().routes;
  let failArticles = true;
  let failDrafts = true;
  let failTags = true;

  const { queryClient } = renderApp({
    path: "/articles",
    routes: {
      ...base,
      "admin/articles/list": () => {
        if (failArticles) {
          failArticles = false;
          return failedReply();
        }

        return base["admin/articles/list"]();
      },
      "admin/articles/drafts": () => {
        if (failDrafts) {
          failDrafts = false;
          return failedReply();
        }

        return base["admin/articles/drafts"]();
      },
      "admin/tags/list": () => {
        if (failTags) {
          failTags = false;
          return failedReply();
        }

        return base["admin/tags/list"]();
      },
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });

  await screen.findByRole("heading", { name: "下書きを読み込めませんでした" });
  await screen.findByText("タグを読み込めませんでした");
  await screen.findByRole("heading", { name: "記事を読み込めませんでした" });
  expectNoBand();

  for (const retry of screen.getAllByRole("button", { name: "もう一度試す" })) {
    await user.click(retry);
  }

  await screen.findByRole("link", { name: "Idea" });
  await screen.findByRole("link", { name: "Winter" });
  await screen.findByRole("button", { name: "海" });
});

test("最後の下書きを非公開として保存すると、棚が閉じて「すべて」チップへ focus を移す", async () => {
  const user = userEvent.setup();

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Idea" });

  await user.click(screen.getByRole("button", { name: "「Idea」の操作" }));
  await user.click(
    await screen.findByRole("menuitem", { name: "非公開として保存" }),
  );

  await screen.findByText("「Idea」を非公開として保存しました。");
  const all = screen.getByRole("button", { name: "すべて" });

  await waitFor(() => {
    expect(document.activeElement === all).toBe(true);
  });
});

test("記事が0件で未絞り込みのときは、タグ欄も絞り込み・並び順の欄も隠す", async () => {
  renderApp({
    path: "/articles",
    routes: createArticleRoutes({ articles: [] }).routes,
  });
  await screen.findByRole("heading", { name: "まだ記事がありません" });

  expect(screen.queryByRole("button", { name: "すべて" })).toBeNull();
  expect(screen.queryByRole("button", { name: "タグ無し" })).toBeNull();
  expect(screen.queryByRole("button", { name: /^絞り込みの条件/v })).toBeNull();
  expect(screen.queryByRole("group", { name: "並べ替え" })).toBeNull();
});

test("記事を待つ間にタグを読み込めなかったら、記事を待たずに知らせ、記事が届いたら同じ知らせの下に条件の行を出す", async () => {
  const base = createServer().routes;
  const gate = Promise.withResolvers<undefined>();

  const { queryClient } = renderApp({
    path: "/articles",
    routes: {
      ...base,
      "admin/articles/list": async () => {
        await gate.promise;

        return base["admin/articles/list"]();
      },
      "admin/tags/list": () => failedReply(),
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  const notice = await screen.findByText("タグを読み込めませんでした");
  await screen.findByText("読み込んでいます");
  expectNoBand();
  gate.resolve(undefined);
  await screen.findByRole("button", { name: /^絞り込みの条件/v });
  expect(screen.getByText("タグを読み込めませんでした")).toBe(notice);
});

test("記事が0件でタグだけを読み込めないときは、知らせだけを出し、絞り込み・並び順の欄は出さない", async () => {
  const { queryClient } = renderApp({
    path: "/articles",
    routes: {
      ...createArticleRoutes({ articles: [] }).routes,
      "admin/tags/list": () => failedReply(),
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  await screen.findByText("タグを読み込めませんでした");
  await screen.findByRole("heading", { name: "まだ記事がありません" });
  expectNoBand();
});

test("記事が0件でも URL で絞り込んでいるときは帯を残し、解除すると帯を隠す", async () => {
  const user = userEvent.setup();

  renderApp({
    path: "/articles?tags=untagged",
    routes: createArticleRoutes({ articles: [] }).routes,
  });
  await screen.findByRole("heading", { name: "条件に合う記事がありません" });
  expect(await screen.findByRole("button", { name: "タグ無し" })).toBeDefined();
  expect(
    screen.getByRole("button", { name: /^絞り込みの条件/v }),
  ).toBeDefined();

  await user.click(screen.getByRole("button", { name: "すべての記事を表示" }));
  await screen.findByRole("heading", { name: "まだ記事がありません" });
  expect(screen.queryByRole("button", { name: "すべて" })).toBeNull();
  expect(screen.queryByRole("button", { name: /^絞り込みの条件/v })).toBeNull();
  expect(screen.queryByRole("group", { name: "並べ替え" })).toBeNull();
});

test("記事が先に届いても、下書きを待つ間は読み込み中を伝え、下書きが無ければ欄を残さない", async () => {
  const base = createServer().routes;
  const gate = Promise.withResolvers<undefined>();

  renderApp({
    path: "/articles",
    routes: {
      ...base,
      "admin/articles/drafts": async () => {
        await gate.promise;

        return { output: { drafts: [] } };
      },
    },
  });

  await screen.findByRole("link", { name: "Winter" });
  await screen.findByText("読み込んでいます");
  gate.resolve(undefined);
  await waitFor(() => {
    expect(screen.queryByText("読み込んでいます")).toBeNull();
  });
  expect(screen.queryByRole("heading", { name: "下書き" })).toBeNull();
});
