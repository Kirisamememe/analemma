import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, test } from "bun:test";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

test("公開中に絞ったまま変換を終えた画像も一覧と枚数に加える", async () => {
  const server = createImageRoutes([
    { title: "港", status: "processing" },
    { title: "浜" },
  ]);

  renderApp({ path: "/images?statuses=published", routes: server.routes });
  await screen.findByRole("link", { name: /浜/v });
  await screen.findByRole("button", { name: /公開中 1/v });
  server.convert(server.images()[0]?.id ?? "", { status: "published" });
  await screen.findByRole("link", { name: /港/v }, { timeout: 4000 });
  await screen.findByRole("button", { name: /公開中 2/v });
}, 8000);

test("別の条件を見ている間に変換を終えた画像も、公開中に絞り直すと一覧に加わる", async () => {
  const server = createImageRoutes([
    { title: "港", status: "processing" },
    { title: "浜" },
  ]);

  renderApp({ path: "/images?statuses=published", routes: server.routes });
  await screen.findByRole("link", { name: /浜/v });
  await userEvent.click(await screen.findByRole("button", { name: "すべて" }));
  await screen.findByRole("link", { name: /港/v });
  server.convert(server.images()[0]?.id ?? "", { status: "published" });
  await userEvent.click(
    screen.getByRole("button", { name: /^絞り込みの条件/v }),
  );
  await userEvent.click(
    await screen.findByRole("checkbox", { name: /^公開中/v }),
  );
  await userEvent.keyboard("{Escape}");
  await screen.findByRole("button", { name: /公開中 2/v });
  await screen.findByRole("link", { name: /港/v });
});

test("空の一覧を受け取ってから最初の集計が成功するまでに公開された画像を出す", async () => {
  const server = createImageRoutes([{ title: "港", status: "processing" }]);
  server.replyNext("admin/images/counts", () => ({
    error: "SERVICE_UNAVAILABLE",
    defined: false,
  }));
  renderApp({ path: "/images?statuses=published", routes: server.routes });
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });
  server.convert(server.images()[0]?.id ?? "", { status: "published" });
  await screen.findByRole("button", { name: /公開中 1/v }, { timeout: 3000 });
  await screen.findByRole("link", { name: /港/v });
});
