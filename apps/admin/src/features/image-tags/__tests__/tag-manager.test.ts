import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as buttons from "@analemma/ui/primitives/button";

import * as tagList from "@/features/image-tags/tag-list";
import * as prints from "@/features/images/ui/tags/tag-prints";
import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { renderApp } from "@/testing/render-app";
import { samplePhoto } from "@/testing/sample-photos";

afterEach(cleanup);

const mountain = { id: crypto.randomUUID(), name: "山" };
const unused = { id: crypto.randomUUID(), name: "プリント候補" };

const createServer = () =>
  createImageRoutes({
    tags: [mountain, unused],
    images: [
      {
        title: "稜線",
        deliveryImages: samplePhoto("dusk-ridge"),
        tags: [mountain],
      },
    ],
  });

const button = (name: string) => screen.getByRole("button", { name });

const rows = () =>
  screen.getAllByRole("row").map((row) => row.getAttribute("aria-label"));

test("名前が重複している間は保存を止めて、作成・改名・削除の結果を表示する", async () => {
  using controls = spyOn(buttons, "Button");

  const otherRename = () =>
    controls.mock.calls.filter(
      ([props]) => props["aria-label"] === "プリント候補の名前を変更",
    ).length;

  using thumbnails = spyOn(prints, "TagPrints");

  const mountainRenders = () =>
    thumbnails.mock.calls.filter(([{ sources }]) => sources.length > 0).length;

  const user = userEvent.setup();
  const rendered = spyOn(tagList, "TagList");

  try {
    renderApp({ path: "/images/tags", routes: createServer().routes });
    await screen.findByRole("row", { name: "山" });
    const initial = mountainRenders();
    expect(initial).toBeGreaterThan(0);
    const other = otherRename();
    expect(other).toBeGreaterThan(0);
    await user.click(button("タグを追加"));
    const name = screen.getByRole("textbox", { name: /タグ名/v });
    const before = rendered.mock.calls.length;
    await user.type(name, "山");
    expect(button("保存").hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("同じ名前のタグがあります")).toBeDefined();
    await user.clear(name);
    await user.type(name, "  海  ");
    expect(rendered.mock.calls.length).toBe(before);
    await user.click(button("保存"));
    await screen.findByRole("row", { name: "海" });
    expect(mountainRenders()).toBe(initial);
    await user.click(button("山の名前を変更"));
    const rename = screen.getByRole("textbox", { name: /タグ名/v });
    await user.clear(rename);
    await user.type(rename, "山並み");
    await user.click(button("保存"));
    await screen.findByRole("row", { name: "山並み" });
    await user.click(button("海を削除"));
    expect(
      screen.getByRole("dialog", { name: "「海」を削除しますか？" }),
    ).toBeDefined();
    await user.click(button("キャンセル"));
    await user.click(button("海を削除"));
    await user.click(button("削除する"));
    await waitFor(() => {
      expect(screen.queryByRole("row", { name: "海" })).toBeNull();
    });
    expect(rows()).toEqual(["山並み", unused.name]);
    expect(otherRename()).toBe(other);
    expect(mountainRenders()).toBe(initial);
  } finally {
    rendered.mockRestore();
  }
});

test("キーボードでタグを並べ替えると、一覧を開き直しても保存した順に並ぶ", async () => {
  const user = userEvent.setup();
  const routes = createServer().routes;
  const { calls } = renderApp({ path: "/images/tags", routes });
  const first = await screen.findByRole("row", { name: "山" });
  using thumbnails = spyOn(prints, "TagPrints");
  await user.click(first);
  await user.keyboard("{Tab}{Enter}{ArrowDown}{Enter}");
  await waitFor(() => {
    expect(rows()).toEqual([unused.name, "山"]);
  });
  expect(calls).toContain("admin/imageTags/reorder");
  expect(screen.getByRole("row", { name: "山" })).toBe(first);
  expect(thumbnails).not.toHaveBeenCalled();
  await user.click(screen.getByRole("link", { name: "一覧へ" }));
  await user.click(await screen.findByRole("link", { name: "タグ管理" }));
  await screen.findByRole("row", { name: "山" });
  expect(rows()).toEqual([unused.name, "山"]);
});

test("一覧の読み込みをやり直し、保存に失敗した名前を同じ Dialog で送り直せる", async () => {
  const user = userEvent.setup();
  const routes = createServer().routes;
  let offline = true;
  let cannotSave = true;
  renderApp({
    path: "/images/tags",
    routes: {
      ...routes,
      "admin/imageTags/list": () =>
        offline ? failedReply() : routes["admin/imageTags/list"](),
      "admin/imageTags/create": (input) =>
        cannotSave ? failedReply() : routes["admin/imageTags/create"](input),
    },
  });
  await screen.findByRole(
    "heading",
    { name: "タグを読み込めませんでした" },
    { timeout: 5500 },
  );
  offline = false;
  await user.click(button("もう一度試す"));
  await screen.findByRole("row", { name: "山" });
  await user.click(button("タグを追加"));
  await user.type(screen.getByRole("textbox", { name: /タグ名/v }), "街角");
  await user.click(button("保存"));
  await screen.findByText(
    "タグの変更を保存できませんでした。もう一度試してください。",
  );
  cannotSave = false;
  await user.click(button("保存"));
  expect(await screen.findByRole("row", { name: "街角" })).toBeDefined();
}, 10000);

test("削除を確認する間にタグが使われたら、理由を知らせて最新の枚数を出す", async () => {
  const user = userEvent.setup();
  const server = createServer();
  const { routes } = server;
  const held = Promise.withResolvers<FakeReply<"admin/imageTags/delete">>();
  renderApp({
    path: "/images/tags",
    routes: { ...routes, "admin/imageTags/delete": () => held.promise },
  });
  await user.click(
    await screen.findByRole("button", { name: "プリント候補を削除" }),
  );
  await user.click(button("削除する"));
  const photo = server.images()[0];

  if (!photo) throw new Error("タグを付ける写真がありません");

  routes["admin/images/addTag"]({ id: photo.id, tagId: unused.id });
  await act(async () => {
    held.resolve({ error: "TAG_IN_USE" });
    await held.promise;
  });
  await screen.findByText("このタグが付いた画像があるため、削除できません。");
  expect(
    screen.queryByRole("button", { name: "プリント候補を削除" }),
  ).toBeNull();
  expect(
    within(screen.getByRole("row", { name: unused.name })).getByText("1枚"),
  ).toBeDefined();
});
