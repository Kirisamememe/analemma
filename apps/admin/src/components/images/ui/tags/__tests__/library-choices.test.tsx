import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";

import { LibraryChoices } from "../library-choices";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("並び順を直接選ぶとき、タグの条件と区別してキーボードで切り替えられる", async () => {
  const user = userEvent.setup();
  const changeOrder = mock(() => undefined);
  renderWithI18n(
    <>
      <LibraryChoices
        variant="match"
        label="タグの絞り込み条件"
        options={[
          { value: "all", label: "すべて含む" },
          { value: "any", label: "いずれかを含む" },
        ]}
        value="all"
        onChange={() => {}}
      />
      <LibraryChoices
        variant="order"
        label="並べ替え"
        options={[
          { value: "uploaded", label: "アップロード順" },
          { value: "taken", label: "撮影日時順" },
        ]}
        value="uploaded"
        onChange={changeOrder}
      />
    </>,
  );
  const group = within(screen.getByRole("group", { name: "並べ替え" }));
  expect(group.getAllByRole("radio")).toHaveLength(2);
  await user.tab();
  await user.tab();
  expect(document.activeElement).toBe(
    group.getByRole("radio", { name: "アップロード順", checked: true }),
  );
  await user.keyboard("{ArrowRight}");
  expect(changeOrder).toHaveBeenCalledWith("taken");
  expect(
    screen.getByRole("radio", { name: "すべて含む", checked: true }),
  ).toBeDefined();
});

test("並べ替えアイコンで現在の順を確認し、候補を選ぶとアイコンに focus が戻る", async () => {
  const user = userEvent.setup();
  const changeOrder = mock(() => undefined);
  renderWithI18n(
    <LibraryChoices
      variant="order"
      label="並べ替え"
      options={[
        { value: "uploaded", label: "アップロード順" },
        { value: "taken", label: "撮影日時順" },
      ]}
      value="uploaded"
      onChange={changeOrder}
    />,
  );
  const trigger = screen.getByRole("button", { name: /並べ替え/v });
  await user.click(trigger);
  expect(
    await screen.findByRole("option", {
      name: "アップロード順",
      selected: true,
    }),
  ).toBeDefined();
  await user.click(screen.getByRole("option", { name: "撮影日時順" }));
  expect(changeOrder).toHaveBeenCalledWith("taken");
  expect(document.activeElement).toBe(trigger);
});
