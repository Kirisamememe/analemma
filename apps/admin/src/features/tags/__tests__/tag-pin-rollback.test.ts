import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

test("固定に失敗して普通のタグに戻ったら、移動先に focus が残っていたときだけ固定ボタンへ focus を戻す", async () => {
  const user = userEvent.setup();
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const held = Promise.withResolvers<FakeReply<"admin/tags/pin">>();

  const server = createImageRoutes({
    tags: [mountain],
    images: [{ title: "稜線", tags: [mountain] }],
  });

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/pin": () => held.promise,
    },
  });

  await user.click(await screen.findByRole("button", { name: "山を固定" }));
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("row", { name: "山" }),
    );
  });

  await act(async () => {
    held.resolve(failedReply());
    await held.promise;
  });

  await screen.findByText(
    "タグの固定状態を変えられませんでした。もう一度試してください。",
  );
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "山を固定" }),
    );
  });
  expect(screen.getByRole("status").textContent).toBe("");
});

test("固定解除に失敗して固定タグに戻ったら、移動先に focus が残っていたときだけ固定タグの行へ focus を戻す", async () => {
  const user = userEvent.setup();
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const held = Promise.withResolvers<FakeReply<"admin/tags/unpin">>();

  const server = createImageRoutes({
    tags: [mountain],
    pinned: [mountain.id],
    images: [{ title: "稜線", tags: [mountain] }],
  });

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/unpin": () => held.promise,
    },
  });

  await screen.findByRole("heading", { name: "固定タグ" });
  await user.click(screen.getByRole("button", { name: "山の固定を外す" }));
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "山を固定 解除中" }),
    );
  });

  await act(async () => {
    held.resolve(failedReply());
    await held.promise;
  });

  await screen.findByText(
    "タグの固定状態を変えられませんでした。もう一度試してください。",
  );
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("row", { name: "山" }),
    );
  });
  expect(screen.getByRole("status").textContent).toBe("");
});

test("固定解除しようとしたタグがすでに消えていたら、理由を知らせて一覧を取り直す", async () => {
  const user = userEvent.setup();
  const mountain = { id: crypto.randomUUID(), name: "山" };

  const server = createImageRoutes({
    tags: [mountain],
    pinned: [mountain.id],
    images: [{ title: "稜線", tags: [mountain] }],
  });

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/unpin": () => {
        server.routes["admin/tags/unpin"]({ id: mountain.id });

        return { error: "NOT_FOUND" };
      },
    },
  });

  await screen.findByRole("heading", { name: "固定タグ" });
  await user.click(screen.getByRole("button", { name: "山の固定を外す" }));
  await screen.findByText("このタグはもうありません。");
  await waitFor(() => {
    expect(screen.queryByRole("heading", { name: "固定タグ" })).toBeNull();
  });
});
