import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

test("画像一覧からタグ管理を開き、使用枚数を確かめて画像一覧に戻る", async () => {
  const user = userEvent.setup();
  const mountain = { id: crypto.randomUUID(), name: "山" };
  const unused = { id: crypto.randomUUID(), name: "プリント候補" };

  const server = createImageRoutes({
    tags: [mountain, unused],
    images: [{ tags: [mountain] }],
  });

  const { history } = renderApp({
    path: "/images",
    routes: server.routes,
  });

  await user.click(await screen.findByRole("link", { name: "タグ管理" }));
  const row = await screen.findByRole("row", { name: "山" });
  expect(history.location.pathname).toBe("/images/tags");
  expect(screen.getByText("2件")).toBeDefined();
  expect(within(row).getByText("1枚")).toBeDefined();
  expect(screen.queryByRole("button", { name: "山を削除" })).toBeNull();
  expect(
    within(screen.getByRole("row", { name: unused.name })).getByText("0枚"),
  ).toBeDefined();
  await user.click(screen.getByRole("link", { name: "一覧へ" }));
  expect(
    await screen.findByRole("button", { name: "写真を追加" }),
  ).toBeDefined();
  expect(history.location.pathname).toBe("/images");
});
