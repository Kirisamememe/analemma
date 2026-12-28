import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/** 保存の確認の Dialog で、保存を選ぶ。 */
export const confirmSave = async (): Promise<void> => {
  const dialog = await screen.findByRole("dialog", {
    name: /件の変更を保存しますか/v,
  });

  await userEvent.click(within(dialog).getByRole("button", { name: "保存" }));
};
