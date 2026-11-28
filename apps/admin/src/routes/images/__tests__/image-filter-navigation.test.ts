import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const tag = { id: "019b0000-0000-7000-8000-00000000000a", name: "海" };

test("タグの条件とタイトル順を続きを読んだ後も保ち、ビューアから同じ一覧の位置に戻る", async () => {
  const server = createImageRoutes({
    tags: [tag],
    images: [
      { title: "対象外" },
      ...Array.from({ length: 52 }, (_, i) => ({
        title: `海${52 - i}`,
        tags: [tag],
      })),
    ],
  });

  renderApp({
    path: `/images?tags=${tag.id}&order=title`,
    routes: server.routes,
  });
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", { name: "さらに読み込む" }),
  );
  expect(screen.queryByRole("link", { name: /対象外/v })).toBeNull();
  await user.click(await screen.findByRole("link", { name: /海51/v }));
  await screen.findByRole("heading", { name: "海51" });
  await user.click(await screen.findByRole("link", { name: "次の画像" }));
  await screen.findByRole("heading", { name: "海52" });
  expect(screen.queryByRole("link", { name: "次の画像" })).toBeNull();
  await user.click(screen.getByRole("link", { name: "一覧へ" }));
  const original = await screen.findByRole("link", { name: /海51/v });
  await waitFor(() => {
    expect(document.activeElement).toBe(original);
  });
  expect(screen.queryByRole("link", { name: /対象外/v })).toBeNull();
});
