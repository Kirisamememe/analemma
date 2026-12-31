import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { sampleTag } from "@/testing/fake-routes/tags/sample-tag";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

test("固定に失敗したら、普通のタグに戻して理由を知らせる", async () => {
  const user = userEvent.setup();
  const mountain = sampleTag("山");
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

  await user.click(await screen.findByRole("button", { name: "「山」を固定" }));
  await screen.findByRole("heading", { name: "固定タグ" });

  await act(async () => {
    held.resolve(failedReply());
    await held.promise;
  });

  await screen.findByText(
    "タグの固定状態を変更できませんでした。もう一度試してください。",
  );
  await screen.findByRole("button", { name: "「山」を固定" });
  expect(screen.queryByRole("heading", { name: "固定タグ" })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("");
});

test("固定解除に失敗したら、固定タグのまま動かさずに理由を知らせる", async () => {
  const user = userEvent.setup();
  const mountain = sampleTag("山");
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
  await user.click(screen.getByRole("button", { name: "「山」の固定を解除" }));
  await screen.findByRole("button", {
    name: "「山」の固定を解除 固定を解除しています",
  });

  await act(async () => {
    held.resolve(failedReply());
    await held.promise;
  });

  await screen.findByText(
    "タグの固定状態を変更できませんでした。もう一度試してください。",
  );
  await screen.findByRole("heading", { name: "固定タグ" });
  expect(
    screen.getByRole("button", { name: "「山」の固定を解除" }),
  ).toBeDefined();
  expect(screen.getByRole("status").textContent).toBe("");
});

test("固定解除しようとしたタグがすでに消えていたら、理由を知らせて一覧を取り直す", async () => {
  const user = userEvent.setup();
  const mountain = sampleTag("山");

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
  await user.click(screen.getByRole("button", { name: "「山」の固定を解除" }));
  await screen.findByText("このタグはもうありません");
  await waitFor(() => {
    expect(screen.queryByRole("heading", { name: "固定タグ" })).toBeNull();
  });
});

test("ページモジュールの条件に使われていて外せなければ、一覧を動かさずに Dialog で知らせる", async () => {
  using transition = spyOn(document, "startViewTransition");
  const user = userEvent.setup();
  const mountain = sampleTag("山");
  const held = Promise.withResolvers<FakeReply<"admin/tags/unpin">>();

  const server = createImageRoutes({ tags: [mountain], pinned: [mountain.id] });

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/unpin": () => held.promise,
    },
  });

  await user.click(
    await screen.findByRole("button", { name: "「山」の固定を解除" }),
  );
  await screen.findByRole("button", {
    name: "「山」の固定を解除 固定を解除しています",
  });

  await act(async () => {
    held.resolve({ error: "TAG_IN_USE" });
    await held.promise;
  });

  await screen.findByRole("dialog", { name: "「山」の固定は解除できません" });
  expect(transition).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).toBeNull();
  await user.click(screen.getByRole("button", { name: "了解" }));

  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  expect(screen.getByRole("heading", { name: "固定タグ" })).toBeDefined();
  expect(
    screen.getByRole("button", { name: "「山」の固定を解除" }),
  ).toBeDefined();
});
