import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { tagsKey } from "@/queries/tags-query";
import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const conditionsName = "絞り込みの条件";
const countsFailed = "枚数を読み込めませんでした";
const tagsFailed = "タグを読み込めませんでした";
const sea = { id: "019b0000-0000-7000-8000-00000000000a", name: "海" };
const tags = [sea];

const conditions = (): HTMLElement =>
  screen.getByRole("button", { name: /^絞り込みの条件/v });

/** タグのチップも、絞り込みの条件のボタンも、並び順も出ていないことを確かめる。 */
const expectNoBand = (): void => {
  expect(screen.queryByRole("button", { name: "すべて" })).toBeNull();
  expect(screen.queryByRole("button", { name: "タグなし" })).toBeNull();
  expect(screen.queryByRole("button", { name: /^絞り込みの条件/v })).toBeNull();
  expect(screen.queryByRole("group", { name: "並べ替え" })).toBeNull();
};

test("初回の集計を待つ間は絞り込みバーの操作を出さず、届いたらタグと枚数のそろったバーを出す", async () => {
  const server = createImageRoutes({ tags, images: [{ tags }, {}] });
  const pending = Promise.withResolvers<FakeReply<"admin/images/counts">>();
  server.replyNext("admin/images/counts", () => pending.promise);
  renderApp({ path: "/images", routes: server.routes });
  await screen.findByRole("list", { name: "画像", busy: false });
  expectNoBand();
  act(() => {
    pending.resolve({
      output: {
        total: 2,
        untagged: 1,
        any: 0,
        all: 0,
        byStatus: [{ status: "published", count: 2 }],
        byTag: [{ tagId: sea.id, count: 1 }],
      },
    });
  });
  await screen.findByRole("button", { name: "すべて", description: "2枚" });
  expect(conditions().textContent).toBe(`${conditionsName}公開中 2`);
  expect(screen.getByRole("group", { name: "並べ替え" })).toBeDefined();
});

test("集計が先に届いても、最初の画像が届くまで絞り込みバーの操作を出さない", async () => {
  const { routes } = createImageRoutes({ tags, images: [{ tags }, {}] });
  const gate = Promise.withResolvers<undefined>();

  const { queryClient } = renderApp({
    path: "/images",
    routes: {
      ...routes,
      "admin/images/list": async (input) => {
        await gate.promise;

        return routes["admin/images/list"](input);
      },
    },
  });

  await screen.findByText("画像を読み込んでいます");
  await waitFor(() => {
    expect(queryClient.getQueryData(tagsKey("images"))).toBeDefined();
    expect(
      queryClient
        .getQueriesData({ queryKey: IMAGE_COUNTS_KEY })
        .some(([, counts]) => counts !== undefined),
    ).toBe(true);
  });
  expectNoBand();
  gate.resolve(undefined);
  await screen.findByRole("button", { name: "すべて", description: "2枚" });
  expect(screen.getByRole("list", { name: "画像", busy: false })).toBeDefined();
  expect(conditions().textContent).toBe(`${conditionsName}公開中 2`);
});

test("画像が0件と確定したら、タグ欄も絞り込み・並び順の欄も出さない", async () => {
  const server = createImageRoutes();
  const pending = Promise.withResolvers<FakeReply<"admin/images/counts">>();
  server.replyNext("admin/images/counts", () => pending.promise);
  const { queryClient } = renderApp({ path: "/images", routes: server.routes });
  await screen.findByRole("heading", { name: "画像はまだありません" });
  expectNoBand();
  act(() => {
    pending.resolve({
      output: {
        total: 0,
        untagged: 0,
        any: 0,
        all: 0,
        byStatus: [],
        byTag: [],
      },
    });
  });
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0);
  });
  expectNoBand();
});

test("画像が0件でも URL で絞り込んでいるときは絞り込みバーを残し、解除するとバーを隠す", async () => {
  const server = createImageRoutes();
  const user = userEvent.setup();
  renderApp({ path: "/images?tags=untagged", routes: server.routes });
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });
  expect(await screen.findByRole("button", { name: "タグなし" })).toBeDefined();
  expect(conditions()).toBeDefined();
  await user.click(screen.getByRole("button", { name: "すべての画像を表示" }));
  await screen.findByRole("heading", { name: "画像はまだありません" });
  expect(screen.queryByRole("button", { name: "すべて" })).toBeNull();
  expect(screen.queryByRole("button", { name: /^絞り込みの条件/v })).toBeNull();
  expect(screen.queryByRole("group", { name: "並べ替え" })).toBeNull();
});

test("タグの集計を待つ間は直前の内訳を保ち、応答後は残った状態の枚数を同じボタンに表示する", async () => {
  const server = createImageRoutes({
    tags,
    images: [{ tags }, {}, { status: "interrupted" }],
  });

  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();
  const button = await screen.findByRole("button", { name: /公開中 2/v });
  expect(button).toBe(conditions());
  expect(button.textContent).toBe(`${conditionsName}公開中 2変換失敗 1`);
  const pending = Promise.withResolvers<FakeReply<"admin/images/counts">>();
  server.replyNext("admin/images/counts", () => pending.promise);
  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("button", { name: "海", pressed: true });
  expect(button.textContent).toBe(`${conditionsName}公開中 2変換失敗 1`);
  act(() => {
    pending.resolve({
      output: {
        total: 3,
        untagged: 2,
        any: 1,
        all: 1,
        byStatus: [{ status: "published", count: 1 }],
        byTag: [{ tagId: sea.id, count: 1 }],
      },
    });
  });
  await waitFor(() => {
    expect(button.textContent).toBe(`${conditionsName}公開中 1`);
  });
  expect(conditions()).toBe(button);
});

test("画像だけの読み込みでは状態別の枚数を保ち、集計に失敗したらボタンから枚数を外す", async () => {
  const server = createImageRoutes({ tags, images: [{ tags }, {}] });
  const { queryClient } = renderApp({ path: "/images", routes: server.routes });
  queryClient.setDefaultOptions({ queries: { retry: false } });
  const user = userEvent.setup();
  const button = await screen.findByRole("button", { name: /公開中 2/v });
  const pending = Promise.withResolvers<FakeReply<"admin/images/list">>();
  const started = Promise.withResolvers<boolean>();
  server.replyNext("admin/images/list", () => {
    started.resolve(true);
    return pending.promise;
  });
  await user.click(screen.getByRole("radio", { name: "撮影日時順" }));
  await started.promise;
  expect(button.textContent).toBe(`${conditionsName}公開中 2`);
  server.replyNext("admin/images/counts", () => ({
    error: "INTERNAL_SERVER_ERROR",
    defined: false,
  }));
  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByText(countsFailed);
  expect(conditions().textContent).toBe(conditionsName);
});

test("初回の集計を再試行する間も絞り込みバーの操作を出さずに同じボタンに focus を保ち、再び失敗したらやり直せる", async () => {
  const server = createImageRoutes();
  const failure = { error: "SERVICE_UNAVAILABLE", defined: false } as const;
  server.replyNext("admin/images/counts", () => failure);
  const { queryClient } = renderApp({ path: "/images", routes: server.routes });
  queryClient.setDefaultOptions({ queries: { retry: false } });
  const retry = await screen.findByRole("button", { name: "もう一度試す" });
  const user = userEvent.setup();
  const pending = Promise.withResolvers<FakeReply<"admin/images/counts">>();
  server.replyNext("admin/images/counts", () => pending.promise);
  await user.click(retry);
  await screen.findByRole("progressbar", { name: "処理中" });
  expect(document.activeElement === retry).toBe(true);
  expectNoBand();
  act(() => {
    pending.resolve(failure);
  });
  await screen.findByText("まだ読み込めません");
  expect(screen.getByRole("button", { name: "もう一度試す" })).toBe(retry);
});

test("複数タグのURLを直接開いたらタグ列が揃ってから解除でき、解除後は「すべて」に focus が戻る", async () => {
  const sky = { id: "019b0000-0000-7000-8000-00000000000b", name: "空" };

  const library = createImageRoutes({
    tags: [...tags, sky],
    images: [{ tags: [...tags, sky] }],
  });

  const pending = Promise.withResolvers<FakeReply<"admin/images/counts">>();
  library.replyNext("admin/images/counts", () => pending.promise);

  const search = new URLSearchParams({
    tags: JSON.stringify([...tags, sky].map((tag) => tag.id)),
  });

  renderApp({ path: "/images?" + search.toString(), routes: library.routes });
  await screen.findByRole("list", { name: "画像", busy: false });
  expect(
    screen.queryByRole("button", { name: /^絞り込みの条件/v }) === null,
  ).toBe(true);
  act(() => {
    pending.resolve({
      output: {
        total: 1,
        untagged: 0,
        any: 1,
        all: 1,
        byStatus: [{ status: "published", count: 1 }],
        byTag: [sea, sky].map(({ id }) => ({ tagId: id, count: 1 })),
      },
    });
  });
  const user = userEvent.setup();
  const all = await screen.findByRole("button", { name: "すべて" });
  await user.click(conditions());
  const dialog = await screen.findByRole("dialog", { name: conditionsName });
  await user.click(
    within(dialog).getByRole("button", { name: "絞り込みを解除" }),
  );
  expect(document.activeElement === all).toBe(true);
});

test("一致条件の集計を待つ間はボタンの要約を保ち、Popover では前の件数で選択を制限しない", async () => {
  const sky = { id: "019b0000-0000-7000-8000-00000000000b", name: "空" };

  const server = createImageRoutes({
    tags: [...tags, sky],
    images: [
      { title: "海と空", tags: [...tags, sky] },
      { title: "海だけ", tags, published: false },
    ],
  });

  const search = new URLSearchParams({
    tags: JSON.stringify([...tags, sky].map((tag) => tag.id)),
  });

  renderApp({ path: `/images?${search.toString()}`, routes: server.routes });
  const user = userEvent.setup();
  const button = await screen.findByRole("button", { name: /公開中 1/v });
  const before = button.textContent;
  await user.click(button);
  const dialog = await screen.findByRole("dialog", { name: conditionsName });
  await within(dialog).findByRole("checkbox", { name: "公開中 1枚" });

  const pending = Promise.withResolvers<FakeReply<"admin/images/counts">>();
  server.replyNext("admin/images/counts", () => pending.promise);

  await user.click(
    within(dialog).getByRole("radio", { name: "すべて含む 1枚" }),
  );
  await within(dialog).findByRole("radio", {
    name: "すべて含む 1枚",
    checked: true,
  });
  expect(button.textContent).toBe(before);
  expect(
    within(dialog)
      .getByRole("checkbox", { name: "変換失敗" })
      .hasAttribute("disabled"),
  ).toBe(false);
  expect(
    within(dialog).getByRole("checkbox", { name: "公開中" }),
  ).toBeDefined();
  expect(
    within(dialog).getByRole("checkbox", { name: "非公開" }),
  ).toBeDefined();

  act(() => {
    pending.resolve({
      output: {
        total: 2,
        untagged: 0,
        any: 2,
        all: 1,
        byStatus: [{ status: "published", count: 1 }],
        byTag: [
          { tagId: sea.id, count: 2 },
          { tagId: sky.id, count: 1 },
        ],
      },
    });
  });
  await within(dialog).findByRole("checkbox", { name: "公開中 1枚" });
  expect(button.textContent).toBe(
    `${conditionsName}公開中 1すべてのタグを含む`,
  );
  expect(
    within(dialog)
      .getByRole("checkbox", { name: "非公開 0枚" })
      .hasAttribute("disabled"),
  ).toBe(true);
});

test("状態で絞り込んだまま集計に失敗しても、選んだ状態をボタンと Popover に残して外せる", async () => {
  const server = createImageRoutes({
    tags,
    images: [
      { title: "港", tags, published: false },
      { title: "沖", published: false },
    ],
  });

  const { history, queryClient } = renderApp({
    path: `/images?statuses=${encodeURIComponent('["unpublished"]')}`,
    routes: server.routes,
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });

  const user = userEvent.setup();
  await screen.findByRole("button", { name: /非公開 2/v });

  server.replyNext("admin/images/counts", () => ({
    error: "INTERNAL_SERVER_ERROR",
    defined: false,
  }));

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByText(countsFailed);
  expect(conditions().textContent).toContain("非公開 絞り込み中");

  await user.click(conditions());
  const dialog = await screen.findByRole("dialog", { name: conditionsName });

  const unpublished = within(dialog).getByRole("checkbox", {
    name: "非公開",
    checked: true,
  });

  await user.click(unpublished);
  await waitFor(() => {
    expect(
      new URLSearchParams(history.location.search).get("statuses"),
    ).toBeNull();
  });
});

test("タグも枚数も読み込めなかったら、タグの列の場所で知らせ、1回の再試行で両方を取り直す", async () => {
  const server = createImageRoutes({ tags, images: [{ tags }, {}] });
  const failure = { error: "SERVICE_UNAVAILABLE", defined: false } as const;
  let failTags = true;
  server.replyNext("admin/images/counts", () => failure);

  const { queryClient } = renderApp({
    path: "/images",
    routes: {
      ...server.routes,
      "admin/tags/list": (input) => {
        if (!failTags) return server.routes["admin/tags/list"](input);

        failTags = false;

        return failure;
      },
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  expect((await screen.findByRole("alert")).textContent).toBe(tagsFailed);
  expect(screen.queryByText(countsFailed)).toBeNull();
  expect(screen.queryByRole("button", { name: /^絞り込みの条件/v })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
  await screen.findByRole("button", { name: "海" });
  expect(conditions().textContent).toBe(`${conditionsName}公開中 2`);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("タグだけを読み込めなくても、状態の絞り込みと並び順は残し、取り直すとタグの列を出す", async () => {
  const server = createImageRoutes({ tags, images: [{ tags }, {}] });
  let failTags = true;

  const { queryClient } = renderApp({
    path: "/images",
    routes: {
      ...server.routes,
      "admin/tags/list": (input) => {
        if (!failTags) return server.routes["admin/tags/list"](input);

        failTags = false;

        return { error: "SERVICE_UNAVAILABLE", defined: false } as const;
      },
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  expect((await screen.findByRole("alert")).textContent).toBe(tagsFailed);

  const button = await screen.findByRole("button", { name: /公開中 2/v });

  expect(button).toBe(conditions());
  expect(screen.getByRole("group", { name: "並べ替え" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "すべて" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
  await screen.findByRole("button", { name: "海" });
  expect(conditions()).toBe(button);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("画像が0件でタグだけを読み込めないときは、知らせだけを出し、絞り込み・並び順の欄は出さない", async () => {
  const server = createImageRoutes();

  const { queryClient } = renderApp({
    path: "/images",
    routes: {
      ...server.routes,
      "admin/tags/list": () =>
        ({ error: "SERVICE_UNAVAILABLE", defined: false }) as const,
    },
  });

  queryClient.setDefaultOptions({ queries: { retry: false } });
  expect((await screen.findByRole("alert")).textContent).toBe(tagsFailed);
  await screen.findByRole("heading", { name: "画像はまだありません" });
  await waitFor(() => {
    expect(
      screen.queryByRole("button", { name: /^絞り込みの条件/v }),
    ).toBeNull();
  });
  expect(screen.queryByRole("group", { name: "並べ替え" })).toBeNull();
});
