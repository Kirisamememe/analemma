import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as buttons from "@analemma/ui/primitives/button";

import { FilterPicker } from "../filter-picker";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const countLabel = (count: number) => `${String(count)}件`;

const toChoices = (names: readonly string[]) =>
  names.map((name) => ({
    name,
    id: name,
    count: 1,
    selected: false,
    pinned: false,
  }));

test("タグ名で候補を絞って選び、一致する候補が無ければ知らせる", async () => {
  const picked: string[] = [];

  const choose = (id: string) => {
    picked.push(id);
  };

  const choices = ["タグ無し", "山", "海岸"].map((name) => ({
    name,
    id: name,
    count: 1,
    selected: false,
    pinned: false,
  }));

  renderWithI18n(
    <FilterPicker
      choices={choices}
      searchable
      countLabel={countLabel}
      onPick={choose}
    />,
    "ja",
  );
  const user = userEvent.setup();
  const search = screen.getByRole("textbox", { name: "タグを検索" });
  expect(screen.getByPlaceholderText("タグ名を入力")).toBe(search);
  await user.type(search, "海");
  expect(screen.queryByRole("button", { name: "タグ無し" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "海岸" }));
  expect(picked).toEqual(["海岸"]);
  await user.type(search, "山");
  expect(screen.getByText("該当するタグがありません")).toBeDefined();
});

test("検索結果に残るタグの候補を入力のたびに描き直さない", async () => {
  using button = spyOn(buttons, "Button");

  const choices = ["山", "山の朝", "海"].map((name) => ({
    id: name,
    name,
    count: 1,
    selected: false,
    pinned: false,
  }));

  renderWithI18n(
    <FilterPicker
      choices={choices}
      searchable
      countLabel={countLabel}
      onPick={() => undefined}
    />,
    "ja",
  );

  const renders = () =>
    button.mock.calls.filter(([props]) => props["aria-label"] === "山の朝")
      .length;

  const before = renders();
  expect(before).toBeGreaterThan(0);
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "タグを検索" }), "山の");
  expect(screen.queryByRole("button", { name: "海" })).toBeNull();
  expect(screen.getByRole("button", { name: "山の朝" })).toBeDefined();
  expect(renders()).toBe(before);
});

test("検索中に候補が7件から6件に減って検索欄が無くなったら、残った検索の文字列でも絞らずにすべての候補を出す", async () => {
  const names = ["山0", "山1", "山2", "山3", "山4", "山5", "海"];

  const { rerender } = renderWithI18n(
    <FilterPicker
      choices={toChoices(names)}
      searchable
      countLabel={countLabel}
      onPick={() => undefined}
    />,
    "ja",
  );

  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "タグを検索" }), "海");
  expect(screen.queryByRole("button", { name: "山0" })).toBeNull();
  await user.clear(screen.getByRole("textbox", { name: "タグを検索" }));
  await user.type(screen.getByRole("textbox", { name: "タグを検索" }), "海岸");
  expect(screen.getByText("該当するタグがありません")).toBeDefined();

  rerender(
    <FilterPicker
      choices={toChoices(names.slice(0, 6))}
      searchable={false}
      countLabel={countLabel}
      onPick={() => undefined}
    />,
  );

  expect(screen.queryByRole("textbox", { name: "タグを検索" })).toBeNull();
  expect(screen.queryByText("該当するタグがありません")).toBeNull();

  for (const name of names.slice(0, 6)) {
    expect(screen.getByRole("button", { name })).toBeDefined();
  }
});
