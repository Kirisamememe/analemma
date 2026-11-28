import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { FilterPicker } from "../filter-picker";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("タグ名で候補を絞って選び、一致する候補が無ければ知らせる", async () => {
  const picked: string[] = [];

  const choices = ["タグ無し", "山", "海岸"].map((name) => ({
    name,
    id: name,
    count: 1,
    selected: false,
    onPick: () => {
      picked.push(name);
    },
  }));

  renderWithI18n(<FilterPicker choices={choices} searchable />, "ja");
  const user = userEvent.setup();
  const search = screen.getByRole("textbox", { name: "タグを検索" });
  await user.type(search, "海");
  expect(screen.queryByRole("button", { name: "タグ無し" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "海岸" }));
  expect(picked).toEqual(["海岸"]);
  await user.type(search, "山");
  expect(screen.getByText("該当するタグがありません")).toBeDefined();
});
