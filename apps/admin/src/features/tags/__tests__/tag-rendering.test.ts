import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as buttons from "@analemma/ui/primitives/button";
import * as collections from "@analemma/ui/primitives/collections";

import * as actionListRow from "@/components/action-list/ui/action-list-row";
import * as pinnedSection from "@/features/tags/sections/pinned-tag-section";
import * as regularSection from "@/features/tags/sections/regular-tag-section";
import * as tagList from "@/features/tags/tag-list";
import * as tagPinButton from "@/features/tags/tag-pin-button";
import type { FakeReply } from "@/testing/create-fake-api";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { sampleTag } from "@/testing/fake-routes/tags/sample-tag";
import { renderApp } from "@/testing/render-app";
import { sampleImage } from "@/testing/sample-images";

afterEach(cleanup);

const mountain = sampleTag("山");
const water = sampleTag("水辺");
const street = sampleTag("街角");
const unused = sampleTag("プリント候補");

const createServer = () =>
  createImageRoutes({
    tags: [mountain, water, street, unused],
    pinned: [mountain.id, water.id],
    images: [
      {
        title: "稜線",
        deliveryImages: sampleImage("dusk-ridge"),
        tags: [mountain, street],
      },
      {
        title: "湖畔",
        deliveryImages: sampleImage("morning-lake"),
        tags: [water],
      },
    ],
  });

const button = (name: string) => screen.getByRole("button", { name });

const spySections = () => {
  const listSpy = spyOn(tagList, "TagList");
  const pinnedSpy = spyOn(pinnedSection, "PinnedTagSection");
  const regularSpy = spyOn(regularSection, "RegularTagSection");

  return {
    counts: () => ({
      list: listSpy.mock.calls.length,
      pinned: pinnedSpy.mock.calls.length,
      regular: regularSpy.mock.calls.length,
    }),
    [Symbol.dispose]: () => {
      listSpy.mockRestore();
      pinnedSpy.mockRestore();
      regularSpy.mockRestore();
    },
  };
};

test("Dialog の開閉とタグ名入力では一覧・各セクション・行のボタンを再レンダリングしない", async () => {
  using sections = spySections();
  using pinButtons = spyOn(tagPinButton, "TagPinButton");
  using rows = spyOn(actionListRow, "ActionListRow");
  const user = userEvent.setup();

  renderApp({ path: "/tags", routes: createServer().routes });
  await screen.findByRole("heading", { name: "固定タグ" });

  const before = {
    ...sections.counts(),
    pinButtons: pinButtons.mock.calls.length,
    rows: rows.mock.calls.length,
  };

  expect(before.list).toBeGreaterThan(0);
  expect(before.pinned).toBeGreaterThan(0);
  expect(before.regular).toBeGreaterThan(0);
  expect(before.rows).toBeGreaterThan(0);

  await user.click(button("タグを追加"));
  const input = screen.getByRole("textbox", { name: /タグ名/v });
  await user.type(input, "新しいタグ");
  await user.click(button("キャンセル"));

  await user.click(button("「街角」の名前を変更"));
  const renameInput = screen.getByRole("textbox", { name: /タグ名/v });
  await user.type(renameInput, "2");
  await user.click(button("キャンセル"));

  await user.click(button("「プリント候補」を削除"));
  await user.click(button("キャンセル"));

  expect(sections.counts()).toEqual({
    list: before.list,
    pinned: before.pinned,
    regular: before.regular,
  });
  expect(pinButtons.mock.calls.length).toBe(before.pinButtons);
  expect(rows.mock.calls.length).toBe(before.rows);
});

test("普通のタグの追加・改名・削除では固定タグ欄と変わらない行を再レンダリングしない", async () => {
  using sections = spySections();
  using reorderable = spyOn(collections, "ReorderableList");
  using controls = spyOn(buttons, "Button");
  using pinButtons = spyOn(tagPinButton, "TagPinButton");
  const user = userEvent.setup();

  renderApp({ path: "/tags", routes: createServer().routes });
  await screen.findByRole("heading", { name: "固定タグ" });

  const untouchedControls = () =>
    controls.mock.calls.filter(
      ([props]) =>
        props["aria-label"] === "「山」の名前を変更" ||
        props["aria-label"] === "「水辺」の名前を変更" ||
        props["aria-label"] === "「街角」の名前を変更",
    ).length;

  const untouchedPinButtons = () =>
    pinButtons.mock.calls.filter(
      ([props]) =>
        props.id === mountain.id ||
        props.id === water.id ||
        props.id === street.id,
    ).length;

  const before = {
    pinned: sections.counts().pinned,
    reorderable: reorderable.mock.calls.length,
    controls: untouchedControls(),
    pinButtons: untouchedPinButtons(),
  };

  expect(before.pinned).toBeGreaterThan(0);
  expect(before.controls).toBeGreaterThan(0);

  await user.click(button("タグを追加"));
  await user.type(screen.getByRole("textbox", { name: /タグ名/v }), "海");
  await user.click(button("保存"));
  await screen.findByText("「海」を追加しました");

  await user.click(button("「海」の名前を変更"));
  const rename = screen.getByRole("textbox", { name: /タグ名/v });
  await user.clear(rename);
  await user.type(rename, "大海");
  await user.click(button("保存"));
  await screen.findByText("「大海」に名前を変更しました");

  await user.click(button("「大海」を削除"));
  await user.click(button("削除"));
  await screen.findByText("「大海」を削除しました");

  expect(sections.counts().pinned).toBe(before.pinned);
  expect(reorderable.mock.calls.length).toBe(before.reorderable);
  expect(untouchedControls()).toBe(before.controls);
  expect(untouchedPinButtons()).toBe(before.pinButtons);
});

test("固定タグの改名では普通のタグ欄と変わらない固定タグ行を再レンダリングしない", async () => {
  using sections = spySections();
  using controls = spyOn(buttons, "Button");
  using pinButtons = spyOn(tagPinButton, "TagPinButton");
  const user = userEvent.setup();

  renderApp({ path: "/tags", routes: createServer().routes });
  await screen.findByRole("heading", { name: "固定タグ" });

  const untouchedControls = () =>
    controls.mock.calls.filter(
      ([props]) =>
        props["aria-label"] === "「水辺」の名前を変更" ||
        props["aria-label"] === "「街角」の名前を変更" ||
        props["aria-label"] === "「プリント候補」の名前を変更",
    ).length;

  const untouchedPinButtons = () =>
    pinButtons.mock.calls.filter(
      ([props]) =>
        props.id === water.id ||
        props.id === street.id ||
        props.id === unused.id,
    ).length;

  const before = {
    regular: sections.counts().regular,
    controls: untouchedControls(),
    pinButtons: untouchedPinButtons(),
  };

  await user.click(button("「山」の名前を変更"));
  const rename = screen.getByRole("textbox", { name: /タグ名/v });
  await user.clear(rename);
  await user.type(rename, "山並み");
  await user.click(button("保存"));
  await screen.findByText("「山並み」に名前を変更しました");

  expect(sections.counts().regular).toBe(before.regular);
  expect(untouchedControls()).toBe(before.controls);
  expect(untouchedPinButtons()).toBe(before.pinButtons);
});

test("固定タグの並べ替えでは普通のタグ欄と各行の本体・改名・削除ボタンを再レンダリングしない", async () => {
  using sections = spySections();
  using rows = spyOn(actionListRow, "ActionListRow");
  using controls = spyOn(buttons, "Button");
  const user = userEvent.setup();
  const server = createServer();
  const held = Promise.withResolvers<FakeReply<"admin/tags/reorderPinned">>();

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/reorderPinned": (input) => {
        server.routes["admin/tags/reorderPinned"](input);

        return held.promise;
      },
    },
  });

  await screen.findByRole("heading", { name: "固定タグ" });

  const nonPinControls = () =>
    controls.mock.calls.filter(
      ([props]) =>
        props["aria-label"] === "「山」の名前を変更" ||
        props["aria-label"] === "「水辺」の名前を変更" ||
        props["aria-label"] === "「街角」の名前を変更" ||
        props["aria-label"] === "「プリント候補」の名前を変更" ||
        props["aria-label"] === "「プリント候補」を削除",
    ).length;

  const before = {
    regular: sections.counts().regular,
    rows: rows.mock.calls.length,
    nonPinControls: nonPinControls(),
  };

  await user.click(screen.getByRole("row", { name: "山" }));
  await user.keyboard("{Tab}{Enter}{ArrowDown}{Enter}");

  await waitFor(() => {
    expect(
      within(screen.getByRole("grid", { name: "固定タグ" }))
        .getAllByRole("row")
        .map((row) => row.textContent),
    ).toEqual(["水辺画像 1解除", "山画像 1解除"]);
  });

  await act(async () => {
    held.resolve({ output: undefined });
    await held.promise;
  });

  await waitFor(() => {
    expect(button("「街角」を固定").hasAttribute("disabled")).toBe(false);
  });

  expect(sections.counts().regular).toBe(before.regular);
  expect(rows.mock.calls.length).toBe(before.rows);
  expect(nonPinControls()).toBe(before.nonPinControls);
});

test("タグの固定と解除の送信から完了まで、移動しない行の本体・改名・削除ボタンを再レンダリングしない", async () => {
  using controls = spyOn(buttons, "Button");
  using rows = spyOn(actionListRow, "ActionListRow");
  const user = userEvent.setup();
  const server = createServer();
  const heldPin = Promise.withResolvers<FakeReply<"admin/tags/pin">>();
  const heldUnpin = Promise.withResolvers<FakeReply<"admin/tags/unpin">>();

  renderApp({
    path: "/tags",
    routes: {
      ...server.routes,
      "admin/tags/pin": (input) => {
        server.routes["admin/tags/pin"](input);

        return heldPin.promise;
      },
      "admin/tags/unpin": (input) => {
        server.routes["admin/tags/unpin"](input);

        return heldUnpin.promise;
      },
    },
  });

  await screen.findByRole("heading", { name: "固定タグ" });

  const untouchedNonPinControls = () =>
    controls.mock.calls.filter(
      ([props]) =>
        props["aria-label"] === "「山」の名前を変更" ||
        props["aria-label"] === "「水辺」の名前を変更" ||
        props["aria-label"] === "「プリント候補」の名前を変更" ||
        props["aria-label"] === "「プリント候補」を削除",
    ).length;

  const beforeControls = untouchedNonPinControls();
  const beforeRows = rows.mock.calls.length;

  await user.click(button("「街角」を固定"));
  expect(button("「街角」の固定を解除 固定しています")).toBeDefined();

  await act(async () => {
    heldPin.resolve({ output: undefined });
    await heldPin.promise;
  });
  await waitFor(() => {
    expect(screen.getByRole("status").textContent).toBe(
      "「街角」を固定しました",
    );
  });

  await user.click(button("「街角」の固定を解除"));
  expect(button("「街角」の固定を解除 固定を解除しています")).toBeDefined();

  await act(async () => {
    heldUnpin.resolve({ output: undefined });
    await heldUnpin.promise;
  });
  await waitFor(() => {
    expect(screen.getByRole("status").textContent).toBe(
      "「街角」の固定を解除しました",
    );
  });

  expect(untouchedNonPinControls()).toBe(beforeControls);
  expect(rows.mock.calls.length).toBe(beforeRows + 2);
});
