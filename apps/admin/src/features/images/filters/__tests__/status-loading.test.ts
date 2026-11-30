import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const statusMessage = "状態を取得中…";
const tags = [{ id: "019b0000-0000-7000-8000-00000000000a", name: "海" }];

test("初回の集計を待つ間は状態を取得中と知らせ、0件が確定したら内訳も知らせも出さない", async () => {
  const server = createImageRoutes();
  const pending = Promise.withResolvers<FakeReply<"admin/images/counts">>();
  server.replyNext("admin/images/counts", () => pending.promise);
  renderApp({ path: "/images", routes: server.routes });
  const message = await screen.findByText(statusMessage);
  expect(screen.getAllByRole("status")).toContain(message);
  expect(screen.queryByRole("term")).toBeNull();
  act(() => {
    pending.resolve({
      output: { total: 0, untagged: 0, any: 0, all: 0, byStatus: [] },
    });
  });
  await screen.findByRole("button", { name: "すべて", description: "0枚" });
  expect(screen.queryByText(statusMessage)).toBeNull();
  expect(screen.queryByRole("term")).toBeNull();
});

test("タグの集計だけを待つ間は内訳を取得中の一文に替え、応答後は残った状態の同じ欄に枚数を表示する", async () => {
  const server = createImageRoutes({
    tags,
    images: [{ tags }, {}, { status: "interrupted" }],
  });

  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();
  const counts = await screen.findByLabelText("画像の状態別枚数");
  const published = within(counts).getByTitle("公開中");
  const value = within(counts).getByText("2", { selector: "dd" });
  const pending = Promise.withResolvers<FakeReply<"admin/images/counts">>();
  server.replyNext("admin/images/counts", () => pending.promise);
  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByText(statusMessage);
  expect(screen.queryByRole("term")).toBeNull();
  expect(screen.queryByRole("definition")).toBeNull();
  act(() => {
    pending.resolve({
      output: {
        total: 3,
        untagged: 2,
        any: 1,
        all: 1,
        byStatus: [{ status: "published", count: 1 }],
      },
    });
  });
  await screen.findByText("1", { selector: "dd" });
  expect(screen.queryByText(statusMessage)).toBeNull();
  expect(screen.getByRole("term")).toBe(published);
  expect(screen.getByRole("definition")).toBe(value);
  expect(value.textContent).toBe("1");
});

test("画像だけの読み込みでは状態別の枚数を保ち、集計に失敗したときは取得中の表示を終える", async () => {
  const server = createImageRoutes({ tags, images: [{ tags }, {}] });
  const { queryClient } = renderApp({ path: "/images", routes: server.routes });
  queryClient.setDefaultOptions({ queries: { retry: false } });
  const user = userEvent.setup();
  const counts = await screen.findByLabelText("画像の状態別枚数");
  const published = within(counts).getByTitle("公開中");
  const pending = Promise.withResolvers<FakeReply<"admin/images/list">>();
  const started = Promise.withResolvers<boolean>();
  server.replyNext("admin/images/list", () => {
    started.resolve(true);
    return pending.promise;
  });
  await user.click(screen.getByRole("radio", { name: "タイトル順" }));
  await started.promise;
  expect(screen.queryByText(statusMessage)).toBeNull();
  expect(screen.getByRole("term")).toBe(published);
  server.replyNext("admin/images/counts", () => ({
    error: "INTERNAL_SERVER_ERROR",
    defined: false,
  }));
  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("heading", {
    name: "タグの絞り込みを読み込めませんでした",
  });
  expect(screen.queryByText(statusMessage)).toBeNull();
  expect(screen.queryByRole("term")).toBeNull();
});

test("初回の集計を再試行する間も同じボタンに focus を保ち、再び失敗したらやり直せる", async () => {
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
  await screen.findByText(statusMessage);
  expect(document.activeElement === retry).toBe(true);
  act(() => {
    pending.resolve(failure);
  });
  await screen.findByText("まだ読み込めません。");
  expect(screen.getByRole("button", { name: "もう一度試す" })).toBe(retry);
  expect(screen.queryByText(statusMessage)).toBeNull();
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
    screen.queryByRole("button", { name: "絞り込みを解除" }) === null,
  ).toBe(true);
  expect(screen.queryByRole("radio", { name: "いずれかを含む" })).toBeNull();
  act(() => {
    pending.resolve({
      output: {
        total: 1,
        untagged: 0,
        any: 1,
        all: 1,
        byStatus: [{ status: "published", count: 1 }],
      },
    });
  });
  const reset = await screen.findByRole("button", { name: "絞り込みを解除" });
  const all = screen.getByRole("button", { name: "すべて" });
  await userEvent.setup().click(reset);
  expect(document.activeElement).toBe(all);
});
