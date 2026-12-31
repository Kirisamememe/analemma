import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { IMAGES_QUERY_KEY } from "@/queries/images-query";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const tag = { id: "019b0000-0000-7000-8000-00000000000a", name: "海" };

const takenAtOf = (rank: number): string =>
  `2025-05-01T00:${String(rank).padStart(2, "0")}:00`;

test("続きを読み込んだ後も、タグの条件と撮影日時順を保ち、ビューアから一覧の同じ位置に戻る", async () => {
  const server = createImageRoutes({
    tags: [tag],
    images: [
      { title: "対象外", takenAt: takenAtOf(59) },
      ...Array.from({ length: 52 }, (_, i) => ({
        title: `海${52 - i}`,
        takenAt: takenAtOf(i + 1),
        tags: [tag],
      })),
    ],
  });

  renderApp({
    path: `/images?tags=${tag.id}&order=taken`,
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

test("撮影日時順の2ページ目の末尾を削除すると、残った末尾の画像に focus が戻る", async () => {
  const server = createImageRoutes(
    Array.from({ length: 52 }, (_, i) => ({
      title: `山${52 - i}`,
      takenAt: takenAtOf(i + 1),
    })),
  );

  renderApp({ path: "/images?order=taken", routes: server.routes });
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
    images: ["C", "B", "A"].map((title, index) => ({
      title,
      takenAt: takenAtOf(index + 1),
      tags: [tag],
    })),
  });

  const second = server.images()[1];

  if (!second) throw new Error("画像が必要です");

  const pending = Promise.withResolvers<boolean>();
  let slow = false;

  const { queryClient } = renderApp({
    path: `/images?tags=${tag.id}&order=taken`,
    routes: {
      ...server.routes,
      "admin/images/list": async (input) => {
        if (slow) await pending.promise;

        return server.routes["admin/images/list"](input);
      },
    },
  });

  const user = userEvent.setup();
  await user.click(await screen.findByRole("link", { name: /\bB\b/v }));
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
  await screen.findByRole("link", { name: /\bB\b/v });
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
  pending.resolve(true);
  const next = await screen.findByRole("link", { name: /\bC\b/v });
  await waitFor(() => {
    expect(document.activeElement === next).toBe(true);
  });
});

test("前後の移動では公開中の画像だけをたどり、非公開にした画像を一覧と前後の行き先から外す", async () => {
  const server = createImageRoutes([
    { title: "港" },
    { title: "川", published: false },
    { title: "海" },
  ]);

  const pending = Promise.withResolvers<boolean>();
  let delay = false;

  const { history } = renderApp({
    path: "/images?statuses=published",
    routes: {
      ...server.routes,
      "admin/images/list": async (input) => {
        if (delay) await pending.promise;

        return server.routes["admin/images/list"](input);
      },
    },
  });

  const user = userEvent.setup();
  await user.click(await screen.findByRole("link", { name: /港/v }));
  await user.click(await screen.findByRole("link", { name: "次の画像" }));
  await screen.findByRole("heading", { name: "海" });
  expect(new URLSearchParams(history.location.search).get("statuses")).toBe(
    '["published"]',
  );
  await user.click(screen.getByRole("button", { name: "非公開にする" }));
  await user.click(
    within(await screen.findByRole("dialog")).getByRole("button", {
      name: "非公開にする",
    }),
  );
  await screen.findByRole("button", { name: "公開する" });
  await waitFor(() => {
    expect(screen.queryByRole("link", { name: "前の画像" }) === null).toBe(
      true,
    );
  });
  delay = true;
  await user.click(screen.getByRole("link", { name: "一覧へ" }));
  await screen.findByRole("link", { name: /港/v });
  expect(screen.queryByRole("link", { name: /海/v }) === null).toBe(true);
  pending.resolve(true);
  await waitFor(() => {
    expect(
      document.activeElement === screen.getByRole("link", { name: /港/v }),
    ).toBe(true);
  });
  expect(screen.queryByRole("link", { name: /川/v })).toBeNull();
});

test("公開は成功して応答だけが失敗しても、「非公開」の絞り込みから外れた画像では前後移動を止める", async () => {
  const server = createImageRoutes([
    { title: "港", published: false },
    { title: "浜", published: false },
  ]);

  const [first] = server.images();

  if (!first) throw new Error("画像が必要です");

  server.replyNext("admin/images/publish", () => {
    server.routes["admin/images/publish"]({ id: first.id });
    return failedReply();
  });
  renderApp({ path: "/images?statuses=unpublished", routes: server.routes });
  await userEvent.click(await screen.findByRole("link", { name: /港/v }));
  await screen.findByRole("link", { name: "次の画像" });
  await userEvent.click(
    await screen.findByRole("button", { name: "公開する" }),
  );
  await screen.findByRole("button", { name: "非公開にする" });
  await waitFor(() => {
    expect(screen.queryByRole("link", { name: "次の画像" }) === null).toBe(
      true,
    );
  });
});

test("ビューアで変換を終えて絞り込みから外れた画像では前後移動を止める", async () => {
  const server = createImageRoutes([
    { title: "港", status: "processing" },
    { title: "浜", status: "processing" },
  ]);

  const [first] = server.images();

  if (!first) throw new Error("画像が必要です");

  renderApp({
    path: `/images/${first.id}?statuses=processing`,
    routes: server.routes,
  });
  await screen.findByRole("link", { name: "次の画像" });
  server.convert(first.id, { status: "published" });
  await screen.findByRole(
    "button",
    { name: "非公開にする" },
    { timeout: 4000 },
  );
  expect(screen.queryByRole("link", { name: "次の画像" }) === null).toBe(true);
}, 8000);
