import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/** 公開か非公開の確認の Dialog で、切り替えを選び、閉じるのを待つ。 */
export const confirmPublication = async (
  action: "公開する" | "非公開にする",
): Promise<void> => {
  const dialog = await screen.findByRole("dialog", {
    name: /公開(?:し|にし)ますか/v,
  });

  await userEvent.click(within(dialog).getByRole("button", { name: action }));
  await waitFor(() => {
    if (dialog.isConnected) throw new Error("確認の Dialog が閉じていません");
  });
};
