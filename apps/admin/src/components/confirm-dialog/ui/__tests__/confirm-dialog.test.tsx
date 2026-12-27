import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const noop = (): void => {};

describe("ConfirmDialog", () => {
  test("見出しと説明を読ませ、キャンセルと確定のボタンをこの順に出す", () => {
    renderWithI18n(
      <ConfirmDialog
        confirmLabel="削除"
        description="削除した記事は元に戻せません。"
        isOpen
        onCancel={noop}
        onConfirm={noop}
        title="「初雪の朝」を削除しますか?"
      />,
      "ja",
    );

    const dialog = screen.getByRole("dialog", {
      name: "「初雪の朝」を削除しますか?",
    });

    const description = within(dialog).getByText(
      "削除した記事は元に戻せません。",
    );

    expect(description.id).not.toBe("");
    expect(dialog.getAttribute("aria-describedby")).toBe(description.id);
    expect(
      within(dialog)
        .getAllByRole("button")
        .map((control) => control.textContent),
    ).toEqual(["キャンセル", "削除"]);
  });

  test("説明が無ければ、説明の文を出さない", () => {
    renderWithI18n(
      <ConfirmDialog
        confirmLabel="非公開にする"
        isOpen
        onCancel={noop}
        onConfirm={noop}
        title="「夕暮れの稜線」を非公開にしますか？"
      />,
      "ja",
    );

    const dialog = screen.getByRole("dialog");

    expect(dialog.textContent).toBe(
      "「夕暮れの稜線」を非公開にしますか？キャンセル非公開にする",
    );
    expect(dialog.getAttribute("aria-describedby") ?? "").toBe("");
  });

  test("やめるボタンの文言を、呼ぶ側の文言に替えられる", () => {
    renderWithI18n(
      <ConfirmDialog
        cancelLabel="編集を続ける"
        confirmLabel="変更を破棄"
        isOpen
        onCancel={noop}
        onConfirm={noop}
        title="保存していない変更があります"
      />,
      "ja",
    );

    expect(screen.getByRole("button", { name: "編集を続ける" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "キャンセル" })).toBeNull();
  });

  test("確定で onConfirm を、キャンセルと Escape で onCancel を呼ぶ", async () => {
    const user = userEvent.setup();
    const onConfirm = mock(noop);
    const onCancel = mock(noop);

    renderWithI18n(
      <ConfirmDialog
        confirmLabel="Revoke"
        isOpen
        onCancel={onCancel}
        onConfirm={onConfirm}
        title="Revoke “Production”?"
      />,
    );

    await user.click(screen.getByRole("button", { name: "Revoke" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test("送っている間は、どちらのボタンも押せず、Escape でも閉じない", async () => {
    const user = userEvent.setup();
    const onConfirm = mock(noop);
    const onCancel = mock(noop);

    renderWithI18n(
      <ConfirmDialog
        confirmLabel="Delete"
        isOpen
        isPending
        onCancel={onCancel}
        onConfirm={onConfirm}
        title="Delete “iPhone”?"
      />,
    );

    const cancel = screen.getByRole("button", { name: "Cancel" });
    const confirm = screen.getByRole("button", { name: "Delete" });

    expect(cancel.hasAttribute("disabled")).toBe(true);
    expect(
      within(confirm).getByRole("progressbar", { name: "Working" }),
    ).toBeDefined();
    await user.click(cancel);
    await user.click(confirm);
    await user.keyboard("{Escape}");
    expect(onCancel).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("確定を止めたときは、確定のボタンだけを押せなくする", async () => {
    const user = userEvent.setup();
    const onConfirm = mock(noop);
    const onCancel = mock(noop);

    renderWithI18n(
      <ConfirmDialog
        confirmLabel="Delete"
        isConfirmDisabled
        isOpen
        onCancel={onCancel}
        onConfirm={onConfirm}
        title="Delete “About”?"
      />,
    );

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
