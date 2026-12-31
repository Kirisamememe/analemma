import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as tiles from "@/components/images/ui/image-tile-body";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";
import { sampleImage } from "@/testing/sample-images";

afterEach(cleanup);

const tag = { id: "019b0000-0000-7000-8000-00000000000a", name: "海" };

const showGallery = (unread = 0) => {
  const { routes } = createImageRoutes({
    tags: [tag],
    images: [
      ...Array.from({ length: 50 }, () => ({ title: "町" })),
      { title: "港", tags: [tag] },
      ...Array.from({ length: unread }, (_, index) => ({
        title: `浜 ${index + 1}`,
        tags: [tag],
      })),
    ],
  });

  const gate = Promise.withResolvers<undefined>();
  renderApp({
    path: "/images",
    routes: {
      ...routes,
      "admin/images/list": async (input) => {
        if (input.tags !== undefined) await gate.promise;

        return routes["admin/images/list"](input);
      },
    },
  });

  return gate;
};

test("条件に合う画像は応答を待つ間も開けて、ページをまたいで先頭に移っても同じリンクを保つ", async () => {
  const gate = showGallery();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", { name: "さらに読み込む" }),
  );
  const image = await screen.findByRole("link", { name: /港$/v });
  await user.click(screen.getByRole("button", { name: tag.name }));
  await waitFor(() => {
    expect(screen.queryAllByRole("link", { name: /町$/v })).toHaveLength(0);
  });
  expect(screen.getByRole("link", { name: /港$/v })).toBe(image);
  expect(image.getAttribute("href")).toContain(tag.id);
  expect(screen.getByRole("list", { name: "画像", busy: true })).toBeDefined();
  gate.resolve(undefined);
  await screen.findByRole("list", { name: "画像", busy: false });
  expect(screen.getByRole("link", { name: /港$/v })).toBe(image);
});

test("読み込んだ範囲に該当する画像が無くても、応答が届くまで空の結果を出さず、絞り込みバーに選んだタグを残す", async () => {
  const gate = showGallery(100);
  const user = userEvent.setup();
  await screen.findByRole("button", { name: "さらに読み込む" });
  await user.click(screen.getByRole("button", { name: tag.name }));
  await screen.findByText("画像を読み込んでいます");
  expect(
    screen.getByRole("button", { name: tag.name, pressed: true }),
  ).toBeDefined();
  expect(
    screen.queryByRole("heading", { name: "条件に合う画像がありません" }),
  ).toBeNull();
  expect(screen.queryByRole("button", { name: "さらに読み込む" })).toBeNull();
  gate.resolve(undefined);
  await screen.findByRole("link", { name: /港$/v });
  await user.click(screen.getByRole("button", { name: "さらに読み込む" }));
  await screen.findByRole("link", { name: /浜 99$/v });
  await user.click(screen.getByRole("button", { name: "さらに読み込む" }));
  await screen.findByRole("link", { name: /浜 100$/v });
  expect(screen.queryByRole("button", { name: "さらに読み込む" })).toBeNull();
});

test("条件を広げても位置の変わる画像の中身を保ち、新たに届いた画像とタグを表示する", async () => {
  using body = spyOn(tiles, "ImageTileBody");
  const sky = { id: "019b0000-0000-7000-8000-00000000000b", name: "空" };

  const { routes, images } = createImageRoutes({
    tags: [tag, sky],
    images: [
      { title: "雲", tags: [sky] },
      { title: "港", tags: [tag], deliveryImages: sampleImage("night-harbor") },
      { title: "岸", tags: [tag] },
      ...Array.from({ length: 50 }, (_, i) => ({
        title: `海 ${i + 1}`,
        tags: [tag],
      })),
    ],
  });

  const gate = Promise.withResolvers<undefined>();
  renderApp({
    path: `/images?tags=${tag.id}`,
    routes: {
      ...routes,
      "admin/images/list": async (input) => {
        if (Array.isArray(input.tags) && input.tags.length === 2) {
          await gate.promise;
        }

        return routes["admin/images/list"](input);
      },
    },
  });
  const user = userEvent.setup();

  const image = await screen.findByRole("link", {
    name: "港",
    description: "海",
  });

  const retained = new Set([
    "港",
    ...Array.from({ length: 47 }, (_, i) => `海 ${i + 1}`),
  ]);

  const rendered = () =>
    body.mock.calls.flatMap(([{ title }]) =>
      title !== null && retained.has(title) ? [title] : [],
    );

  const initial = rendered();
  expect(new Set(initial)).toEqual(retained);
  await user.click(screen.getByRole("button", { name: "空" }));
  await screen.findByRole("list", { name: "画像", busy: true });
  const preview = rendered();
  expect(image.getAttribute("href")).toContain(sky.id);
  const edited = images().find(({ title }) => title === "岸");

  if (edited === undefined) throw new Error("岸の画像が必要です");

  routes["admin/images/addTag"]({ id: edited.id, tagId: sky.id });
  gate.resolve(undefined);
  await screen.findByRole("link", { name: /雲$/v });
  await screen.findByRole("link", { name: /岸$/v, description: /空/v });
  const loaded = rendered();
  await user.click(screen.getByRole("button", { name: "さらに読み込む" }));
  await screen.findByRole("link", { name: /海 50$/v });
  expect([preview, loaded, rendered()]).toEqual([initial, initial, initial]);
});
