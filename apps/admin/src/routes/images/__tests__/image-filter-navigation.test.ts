import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { IMAGES_QUERY_KEY } from "@/queries/images-query";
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

test("タイトル順の2ページ目の末尾を削除すると、残った末尾の画像に focus が戻る", async () => {
  const server = createImageRoutes(
    Array.from({ length: 52 }, (_, i) => ({ title: `山${52 - i}` })),
  );

  renderApp({ path: "/images?order=title", routes: server.routes });
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", { name: "さらに読み込む" }),
  );
  await user.click(await screen.findByRole("link", { name: /山52/v }));
  await user.click(await screen.findByRole("button", { name: "画像を削除" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: "削除" }));
  const previous = await screen.findByRole("link", { name: /山51/v });
  await waitFor(() => {
    expect(document.activeElement).toBe(previous);
  });
});

test("タグを外した後の一覧を取り直す間は focus の復元を待ち、元の位置に残った隣の画像へ戻る", async () => {
  const server = createImageRoutes({
    tags: [tag],
    images: ["C", "B", "A"].map((title) => ({ title, tags: [tag] })),
  });

  const second = server.images()[1];

  if (!second) throw new Error("画像が必要です");

  const pending = Promise.withResolvers<boolean>();
  let slow = false;

  const { queryClient } = renderApp({
    path: `/images?tags=${tag.id}&order=title`,
    routes: {
      ...server.routes,
      "admin/images/list": async (input) => {
        if (slow) await pending.promise;

        return server.routes["admin/images/list"](input);
      },
    },
  });

  const user = userEvent.setup();
  await user.click(await screen.findByRole("link", { name: /B$/v }));
  await screen.findByRole("heading", { name: "B" });
  server.routes["admin/images/removeTag"]({
    id: second.id,
    tagId: tag.id,
  });
  await queryClient.invalidateQueries({
    queryKey: IMAGES_QUERY_KEY,
    refetchType: "none",
  });
  slow = true;
  await user.click(screen.getByRole("link", { name: "一覧へ" }));
  await screen.findByRole("link", { name: /B$/v });
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
  pending.resolve(true);
  const next = await screen.findByRole("link", { name: /C$/v });
  await waitFor(() => {
    expect(document.activeElement === next).toBe(true);
  });
});
