import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";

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
      onChange={choose}
      onCreate={create}
    />,
    "ja",
  );
  const search = screen.getByRole("textbox", { name: "タグを検索" });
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
