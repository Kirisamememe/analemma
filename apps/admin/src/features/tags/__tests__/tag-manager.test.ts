import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as buttons from "@analemma/ui/primitives/button";

import * as tagList from "@/features/tags/tag-list";
import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { failedReply } from "@/testing/fake-routes/fake-replies";
import { renderApp } from "@/testing/render-app";
import { sampleImage } from "@/testing/sample-images";

afterEach(cleanup);

const mountain = { id: crypto.randomUUID(), name: "山" };
const water = { id: crypto.randomUUID(), name: "水辺" };
const unused = { id: crypto.randomUUID(), name: "プリント候補" };

const createServer = (pinned: readonly string[] = []) =>
  createImageRoutes({
    tags: [mountain, unused],
    pinned,
    images: [
      {
        title: "稜線",
        deliveryImages: sampleImage("dusk-ridge"),
        tags: [mountain],
      },
    ],
  });

const button = (name: string) => screen.getByRole("button", { name });

const dragHandle = (name: string) =>
  within(screen.getByRole("row", { name })).getByRole("button", {
    name: /ドラッグ/v,
  });

const rows = () =>
  within(screen.getByRole("main"))
    .getAllByRole("listitem")
    .map((row) => row.textContent);

const pinnedRows = () =>
  within(screen.getByRole("grid", { name: "固定タグ" }))
    .getAllByRole("row")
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

  const user = userEvent.setup();
  const rendered = spyOn(tagList, "TagList");

  try {
    renderApp({ path: "/tags", routes: createServer().routes });
    await findRow("山");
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
    expect(screen.getByText("「海」を追加しました。")).toBeDefined();
    await user.click(button("山の名前を変更"));
    const rename = screen.getByRole("textbox", { name: /タグ名/v });
    await user.clear(rename);
    await user.type(rename, "山並み");
    await user.click(button("保存"));
    await findRow("山並み");
    expect(screen.getByText("「山並み」に名前を変更しました。")).toBeDefined();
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
    expect(screen.getByText("「海」を削除しました。")).toBeDefined();
    await waitFor(() => {
      expect(document.activeElement).toBe(button("タグを追加"));
    });
    expect(rows()).toEqual([
      "山並み画像 1固定名前を変更",
      `${unused.name}未使用固定名前を変更削除`,
    ]);
    expect(otherRename()).toBe(other);
  } finally {
    rendered.mockRestore();
  }
});

test("固定タグが無ければ固定タグの欄を出さず、行に固定・改名・未使用の削除を置く", async () => {
  const routes = createImageRoutes({
    tags: [unused, mountain],
    images: [{ title: "稜線", tags: [mountain] }],
  }).routes;

  renderApp({ path: "/tags", routes });
  const row = await findRow("山");
  expect(screen.queryByRole("heading", { name: "固定タグ" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "普通のタグ" })).toBeNull();
  expect(rows()).toEqual([
    "山画像 1固定名前を変更",
    `${unused.name}未使用固定名前を変更削除`,
  ]);
  expect(
    within(row)
      .getAllByRole("button")
      .map((control) => control.getAttribute("aria-label")),
  ).toEqual(["山を固定", "山の名前を変更"]);
  expect(
    within(await findRow(unused.name))
      .getAllByRole("button")
      .map((control) => control.getAttribute("aria-label")),
  ).toEqual([
    `${unused.name}を固定`,
    `${unused.name}の名前を変更`,
    `${unused.name}を削除`,
  ]);
});

test("普通のタグが無ければ、追加ボタンと固定タグの欄だけを出す", async () => {
  const routes = createImageRoutes({
    tags: [mountain, water],
    pinned: [mountain.id, water.id],
    images: [{ title: "稜線", tags: [mountain] }],
  }).routes;

  renderApp({ path: "/tags", routes });
  await screen.findByRole("heading", { name: "固定タグ" });
  expect(screen.queryByRole("heading", { name: "普通のタグ" })).toBeNull();
  expect(screen.queryByText("タグはまだありません")).toBeNull();
  expect(button("タグを追加")).toBeDefined();
  expect(pinnedRows()).toEqual([
    "山画像 1外す名前を変更",
    "水辺未使用外す名前を変更削除",
  ]);
});

test("固定は即時に移り、固定を外す操作は確認 Dialog を経て Toast で知らせる", async () => {
  const user = userEvent.setup();
  const server = createServer();
  const held = Promise.withResolvers<FakeReply<"admin/tags/pin">>();

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/pin": () => held.promise,
    },
  });

  await findRow("山");
  await user.click(button("山を固定"));

  expect(screen.getByRole("heading", { name: "固定タグ" })).toBeDefined();
  expect(screen.getByRole("heading", { name: "普通のタグ" })).toBeDefined();
  expect(pinnedRows()).toEqual(["山画像 1外す名前を変更"]);
  const pinningButton = button("山の固定を外す 固定中");
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("row", { name: "山" }),
    );
  });
  expect(pinningButton.getAttribute("aria-disabled")).toBe("true");
  expect(screen.getByRole("progressbar", { name: "固定中" })).toBeDefined();
  expect(button(`${unused.name}を固定`).hasAttribute("disabled")).toBe(true);

  await act(async () => {
    server.routes["admin/tags/pin"]({ id: mountain.id });
    held.resolve({ output: undefined });
    await held.promise;
  });

  await waitFor(() => {
    expect(button("山の固定を外す").getAttribute("aria-disabled")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe(
      "「山」を固定しました。",
    );
  });
  expect(document.activeElement).toBe(screen.getByRole("row", { name: "山" }));
  expect(screen.queryByRole("alert")).toBeNull();

  await user.click(button("山の固定を外す"));
  expect(
    screen.getByRole("dialog", { name: "「山」の固定を外しますか？" }),
  ).toBeDefined();
  await user.click(button("キャンセル"));
  expect(pinnedRows()).toEqual(["山画像 1外す名前を変更"]);

  await user.click(button("山の固定を外す"));

  const dialog = screen.getByRole("dialog", {
    name: "「山」の固定を外しますか？",
  });

  await user.click(within(dialog).getByRole("button", { name: "外す" }));

  await waitFor(() => {
    expect(screen.queryByRole("heading", { name: "固定タグ" })).toBeNull();
  });
  expect(screen.getByText("「山」の固定を外しました。")).toBeDefined();
  expect(rows()).toEqual([
    "山画像 1固定名前を変更",
    `${unused.name}未使用固定名前を変更削除`,
  ]);
});

test("固定タグが1件だけのときは並べ替えできず、2件以上ならキーボードで並べ替えられる", async () => {
  const user = userEvent.setup();

  const server = createImageRoutes({
    tags: [mountain, water, unused],
    pinned: [mountain.id],
    images: [{ title: "稜線", tags: [mountain, water] }],
  });

  renderApp({ path: "/tags", routes: server.routes });
  await screen.findByRole("heading", { name: "固定タグ" });
  expect(dragHandle("山").hasAttribute("disabled")).toBe(true);

  await user.click(button("水辺を固定"));
  await waitFor(() => {
    expect(pinnedRows()).toEqual([
      "山画像 1外す名前を変更",
      "水辺画像 1外す名前を変更",
    ]);
    expect(document.activeElement).toBe(
      screen.getByRole("row", { name: "水辺" }),
    );
  });

  expect(dragHandle("山").hasAttribute("disabled")).toBe(false);
  await user.click(screen.getByRole("row", { name: "山" }));
  await user.keyboard("{Tab}{Enter}{ArrowDown}{Enter}");

  await waitFor(() => {
    expect(pinnedRows()).toEqual([
      "水辺画像 1外す名前を変更",
      "山画像 1外す名前を変更",
    ]);
  });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("並べ替えが ORDER_MISMATCH で失敗したら、理由を知らせて最新の並びに戻す", async () => {
  const user = userEvent.setup();

  const server = createImageRoutes({
    tags: [mountain, water],
    pinned: [mountain.id, water.id],
    images: [{ title: "稜線", tags: [mountain, water] }],
  });

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/reorderPinned": () => ({ error: "ORDER_MISMATCH" }),
    },
  });

  await screen.findByRole("heading", { name: "固定タグ" });
  await user.click(screen.getByRole("row", { name: "山" }));
  await user.keyboard("{Tab}{Enter}{ArrowDown}{Enter}");

  await screen.findByText(
    "固定タグがほかで変わったため、最新の一覧を読み込み直しました。",
  );
  await waitFor(() => {
    expect(pinnedRows()).toEqual([
      "山画像 1外す名前を変更",
      "水辺画像 1外す名前を変更",
    ]);
  });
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

test("削除を確認する間にタグが使われたら、理由を知らせて最新の件数を出す", async () => {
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
  expect(within(await findRow(unused.name)).getByText("画像 1")).toBeDefined();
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

test("固定タグだけ・普通のタグだけの境目をまたぐ追加と削除で、ほかの行の操作を描き直さない", async () => {
  using controls = spyOn(buttons, "Button");
  const user = userEvent.setup();

  const server = createImageRoutes({
    tags: [mountain],
    pinned: [mountain.id],
    images: [{ title: "稜線", tags: [mountain] }],
  });

  const mountainRename = () =>
    controls.mock.calls.filter(
      ([props]) => props["aria-label"] === "山の名前を変更",
    ).length;

  renderApp({ path: "/tags", routes: server.routes });
  await screen.findByRole("heading", { name: "固定タグ" });
  const before = mountainRename();
  expect(before).toBeGreaterThan(0);

  await user.click(button("タグを追加"));
  await user.type(screen.getByRole("textbox", { name: /タグ名/v }), "海");
  await user.click(button("保存"));
  await findRow("海");
  expect(mountainRename()).toBe(before);

  await user.click(button("海を削除"));
  await user.click(button("削除する"));
  await waitFor(() => {
    expect(screen.queryByText("海")).toBeNull();
  });
  expect(mountainRename()).toBe(before);
});

test("固定解除に失敗したら同じ Dialog で送り直せ、消えていたら閉じて一覧を取り直す", async () => {
  const user = userEvent.setup();
  const server = createServer([mountain.id]);
  let phase: "fail" | "ok" | "gone" = "fail";

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/unpin": (input) => {
        if (phase === "fail") return failedReply();

        if (phase === "gone") return { error: "NOT_FOUND" };

        return server.routes["admin/tags/unpin"](input);
      },
    },
  });

  await screen.findByRole("heading", { name: "固定タグ" });
  await user.click(button("山の固定を外す"));

  const dialog = screen.getByRole("dialog", {
    name: "「山」の固定を外しますか？",
  });

  await user.click(within(dialog).getByRole("button", { name: "外す" }));
  await screen.findByText(
    "タグの固定状態を変えられませんでした。もう一度試してください。",
  );
  expect(screen.getByRole("dialog")).toBeDefined();

  phase = "gone";
  server.routes["admin/tags/unpin"]({ id: mountain.id });
  await user.click(within(dialog).getByRole("button", { name: "外す" }));
  await screen.findByText("このタグはもうありません。");
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("heading", { name: "固定タグ" })).toBeNull();
  });
});
