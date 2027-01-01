import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";

import { UnpinBlockedDialog } from "@/features/tags/dialogs/unpin-blocked-dialog";
import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("固定を外せない理由を伝え、了解ボタン1つで閉じる", async () => {
  const user = userEvent.setup();
  const onClose = mock((): void => {});

  renderWithI18n(
    <UnpinBlockedDialog isOpen name="山" onClose={onClose} />,
    "ja",
  );

  const dialog = screen.getByRole("dialog", {
    name: "「山」の固定は解除できません",
  });

  expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
  expect(
    within(dialog).getByText(
      "このタグは、ページモジュールの記事の一覧に使われています。先にそのページモジュールで、別の一覧に差し替えるか、外してください。",
    ),
  ).toBeDefined();
  expect(
    within(dialog)
      .getAllByRole("button")
      .map((control) => control.textContent),
  ).toEqual(["了解"]);

  await user.click(within(dialog).getByRole("button", { name: "了解" }));
  expect(onClose).toHaveBeenCalledTimes(1);
});
