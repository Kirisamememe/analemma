import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as buttons from "@analemma/ui/primitives/button";

import * as prints from "@/features/images/ui/tags/tag-prints";
import * as tagList from "@/features/tags/tag-list";
import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { renderApp } from "@/testing/render-app";
import { sampleImage } from "@/testing/sample-images";

afterEach(cleanup);

const mountain = { id: crypto.randomUUID(), name: "山" };
const unused = { id: crypto.randomUUID(), name: "プリント候補" };

const createServer = () =>
  createImageRoutes({
    tags: [mountain, unused],
    images: [
      {
        title: "稜線",
        deliveryImages: sampleImage("dusk-ridge"),
        tags: [mountain],
      },
    ],
  });

const button = (name: string) => screen.getByRole("button", { name });

const rows = () =>
  within(screen.getByRole("main"))
    .getAllByRole("listitem")
    .map((row) => row.textContent);

const findRow = (name: string) =>
  waitFor(() => {
    const row = within(screen.getByRole("main"))
      .getAllByRole("listitem")
      .find((item) => within(item).queryByText(name) !== null);

    if (row === undefined) throw new Error(`「${name}」の行がまだ無い`);

    return row;
  });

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
    renderApp({ path: "/tags", routes: createServer().routes });
    await findRow("山");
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
    await findRow("海");
    expect(mountainRenders()).toBe(initial);
    await user.click(button("山の名前を変更"));
    const rename = screen.getByRole("textbox", { name: /タグ名/v });
    await user.clear(rename);
    await user.type(rename, "山並み");
    await user.click(button("保存"));
    await findRow("山並み");
    await user.click(button("海を削除"));
    expect(
      screen.getByRole("dialog", { name: "「海」を削除しますか？" }),
    ).toBeDefined();
    await user.click(button("キャンセル"));
    await user.click(button("海を削除"));
    await user.click(button("削除する"));
    await waitFor(() => {
      expect(screen.queryByText("海")).toBeNull();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(button("タグを追加"));
    });
    expect(rows()).toEqual(["山並み1枚", `${unused.name}0枚`]);
    expect(otherRename()).toBe(other);
    expect(mountainRenders()).toBe(initial);
  } finally {
    rendered.mockRestore();
  }
});

test("server が返す順のまま並べ、行には名前の変更と、使っていないタグの削除だけを置く", async () => {
  const routes = createImageRoutes({
    tags: [unused, mountain],
    images: [{ title: "稜線", tags: [mountain] }],
  }).routes;

  renderApp({ path: "/tags", routes });
  const row = await findRow("山");
  expect(rows()).toEqual(["山1枚", `${unused.name}0枚`]);
  expect(
    within(row)
      .getAllByRole("button")
      .map((control) => control.getAttribute("aria-label")),
  ).toEqual(["山の名前を変更"]);
  expect(
    within(await findRow(unused.name))
      .getAllByRole("button")
      .map((control) => control.getAttribute("aria-label")),
  ).toEqual([`${unused.name}の名前を変更`, `${unused.name}を削除`]);
});

test("一覧の読み込みをやり直し、保存に失敗した名前を同じ Dialog で送り直せる", async () => {
  const user = userEvent.setup();
  const routes = createServer().routes;
  let offline = true;
  let cannotSave = true;
  renderApp({
    path: "/tags",
    routes: {
      ...routes,
      "admin/tags/list": () =>
        offline ? failedReply() : routes["admin/tags/list"](),
      "admin/tags/create": (input) =>
        cannotSave ? failedReply() : routes["admin/tags/create"](input),
    },
  });
  await screen.findByRole(
    "heading",
    { name: "タグを読み込めませんでした" },
    { timeout: 5500 },
  );
  offline = false;
  await user.click(button("もう一度試す"));
  await findRow("山");
  await user.click(button("タグを追加"));
  await user.type(screen.getByRole("textbox", { name: /タグ名/v }), "街角");
  await user.click(button("保存"));
  await screen.findByText(
    "タグの変更を保存できませんでした。もう一度試してください。",
  );
  cannotSave = false;
  await user.click(button("保存"));
  expect(await findRow("街角")).toBeDefined();
}, 10000);

test("削除を確認する間にタグが使われたら、理由を知らせて最新の枚数を出す", async () => {
  const user = userEvent.setup();
  const server = createServer();
  const { routes } = server;
  const held = Promise.withResolvers<FakeReply<"admin/tags/delete">>();
  renderApp({
    path: "/tags",
    routes: { ...routes, "admin/tags/delete": () => held.promise },
  });
  await user.click(
    await screen.findByRole("button", { name: "プリント候補を削除" }),
  );
  await user.click(button("削除する"));
  const image = server.images()[0];

  if (!image) throw new Error("タグを付ける画像がありません");

  routes["admin/images/addTag"]({ id: image.id, tagId: unused.id });
  await act(async () => {
    held.resolve({ error: "TAG_IN_USE" });
    await held.promise;
  });
  await screen.findByText("このタグが付いた画像があるため、削除できません。");
  expect(
    screen.queryByRole("button", { name: "プリント候補を削除" }),
  ).toBeNull();
  expect(within(await findRow(unused.name)).getByText("1枚")).toBeDefined();
});

test("タグが無ければ、一覧の代わりにまだ無いことを出し、作ると一覧に替える", async () => {
  const user = userEvent.setup();
  renderApp({ path: "/tags", routes: createImageRoutes().routes });

  expect(await screen.findByText("タグはまだありません")).toBeDefined();
  expect(within(screen.getByRole("main")).queryByRole("list")).toBeNull();

  await user.click(button("タグを追加"));
  await user.type(screen.getByRole("textbox", { name: /タグ名/v }), "山");
  await user.click(button("保存"));

  await findRow("山");
  expect(screen.queryByText("タグはまだありません")).toBeNull();
});
