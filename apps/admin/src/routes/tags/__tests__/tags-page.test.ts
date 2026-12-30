import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { sampleTag } from "@/testing/fake-routes/tags/sample-tag";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const findRow = (name: string) =>
  waitFor(() => {
    const row = within(screen.getByRole("main"))
      .getAllByRole("listitem")
      .find((item) => within(item).queryByText(name) !== null);

    if (row === undefined) throw new Error(`「${name}」の行がまだ無い`);

    return row;
  });

test("画像一覧からタグ管理を開き、使用件数を確かめてナビから画像一覧に戻る", async () => {
  const user = userEvent.setup();
  const mountain = sampleTag("山");
  const unused = sampleTag("プリント候補");

  const server = createImageRoutes({
    tags: [mountain, unused],
    images: [{ tags: [mountain] }],
  });

  const { history } = renderApp({
    path: "/images",
    routes: server.routes,
  });

  await user.click(
    await within(await screen.findByRole("main")).findByRole("link", {
      name: "タグ管理",
    }),
  );
  const row = await findRow("山");
  expect(history.location.pathname).toBe("/tags");
  expect(
    within(screen.getByRole("main")).getByRole("heading", {
      level: 1,
      name: "タグ管理",
    }),
  ).toBeDefined();
  expect(screen.queryByRole("link", { name: "一覧へ" })).toBeNull();
  expect(within(row).getByText("画像 1")).toBeDefined();
  expect(screen.queryByRole("button", { name: "「山」を削除" })).toBeNull();
  expect(within(await findRow(unused.name)).getByText("未使用")).toBeDefined();

  const nav = within(
    within(screen.getByRole("complementary")).getByRole("navigation", {
      name: "メイン",
    }),
  );

  expect(
    nav.getByRole("link", { current: "page", name: "タグ管理" }),
  ).toBeDefined();
  expect(nav.getByRole("link", { current: false, name: "画像" })).toBeDefined();
  await user.click(nav.getByRole("link", { name: "画像" }));
  expect(
    await screen.findByRole("button", { name: "画像を追加" }),
  ).toBeDefined();
  expect(history.location.pathname).toBe("/images");
});
