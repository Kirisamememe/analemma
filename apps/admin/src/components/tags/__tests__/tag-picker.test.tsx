import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { createRef } from "react";

import * as buttons from "@analemma/ui/primitives/button";

import { TagPicker } from "../tag-picker";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("同名のタグは作らず既存の候補を選び、選択後も検索を続けられる", async () => {
  const choose = mock(() => undefined);

  const create = mock((_name: string, assigned: () => void) => {
    assigned();
  });

  const sea = { id: "sea", name: "海" };
  const tags = [sea, { id: "day", name: "昼" }];
  const user = userEvent.setup();
  renderWithI18n(
    <TagPicker
      tags={tags}
      selected={[]}
      isDisabled={false}
      searchRef={createRef()}
      onChange={choose}
      onCreate={create}
    />,
    "ja",
  );

  const search = screen.getByRole("textbox", { name: "タグを検索" });

  expect(screen.queryByText("16文字まで")).toBeNull();
  expect(screen.getByPlaceholderText("タグ名を入力")).toBe(search);
  await user.type(search, "あ".repeat(17));
  expect(screen.queryByRole("button", { name: /作成して付ける/v })).toBeNull();
  expect(
    screen.getByText(
      "タグ名は制御文字を含まない16文字以内で入力してください。",
    ),
  ).toBeDefined();
  await user.clear(search);
  await user.type(search, ` ${"あ".repeat(16)} `);
  expect(
    screen.getByRole("button", {
      name: `「${"あ".repeat(16)}」を作成して付ける`,
    }),
  ).toBeDefined();
  expect(
    screen.queryByText(
      "タグ名は制御文字を含まない16文字以内で入力してください。",
    ),
  ).toBeNull();
  await user.clear(search);
  await user.type(search, "海");
  expect(screen.queryByRole("button", { name: /作成して付ける/v })).toBeNull();
  await user.click(screen.getByRole("button", { name: "海" }));
  expect(choose).toHaveBeenCalledWith(sea, true);
  expect(document.activeElement).toBe(search);
  await user.type(search, " 夕空 ");
  await user.click(
    screen.getByRole("button", { name: "「夕空」を作成して付ける" }),
  );
  expect(create.mock.calls[0]?.[0]).toBe("夕空");
  expect(screen.getByDisplayValue("")).toBe(search);
});

test("タグ名を押しても外れず、右端のボタンで外すと検索欄に戻る", async () => {
  const choose = mock(() => undefined);
  const tag = { id: "mountain", name: "山" };
  renderWithI18n(
    <TagPicker
      tags={[tag]}
      selected={[tag]}
      isDisabled={false}
      searchRef={createRef()}
      onChange={choose}
      onCreate={() => undefined}
    />,
    "ja",
  );
  const user = userEvent.setup();
  await user.click(screen.getByText("山"));
  expect(choose).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "山を選択から外す" }));
  expect(choose).toHaveBeenCalledWith(tag, false);
  expect(document.activeElement).toBe(
    screen.getByRole("textbox", { name: "タグを検索" }),
  );
});

test("検索結果に残る候補と画像に付けたタグを入力のたびに描き直さない", async () => {
  using button = spyOn(buttons, "Button");
  const forest = { id: "forest", name: "森" };

  const tags = [
    forest,
    { id: "sea", name: "海" },
    { id: "dawn", name: "山の朝" },
  ];

  renderWithI18n(
    <TagPicker
      tags={tags}
      selected={[forest]}
      isDisabled={false}
      searchRef={createRef()}
      onChange={() => undefined}
      onCreate={() => undefined}
    />,
    "ja",
  );

  const renders = (label: string) =>
    button.mock.calls.filter(([props]) => props["aria-label"] === label).length;

  const before = [renders("山の朝"), renders("森を選択から外す")];
  expect(before.every((count) => count > 0)).toBe(true);
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "タグを検索" }), "山の");
  expect(screen.queryByRole("button", { name: "海" })).toBeNull();
  expect(screen.getByRole("button", { name: "山の朝" })).toBeDefined();
  expect([renders("山の朝"), renders("森を選択から外す")]).toEqual(before);
});
