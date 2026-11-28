import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";

import { TagChoice } from "../tag-choice";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("タグ名で選択状態を読み取れ、キーボードで切り替えられる", async () => {
  const user = userEvent.setup();
  const change = mock(() => undefined);
  renderWithI18n(
    <TagChoice
      description="3枚"
      name="山"
      selected
      count={3}
      onChange={change}
    />,
  );
  const input = screen.getByRole("button", { name: "山", pressed: true });
  await user.tab();
  expect(document.activeElement).toBe(input);
  await user.keyboard("{Enter}");
  expect(change).toHaveBeenCalledTimes(1);
});
