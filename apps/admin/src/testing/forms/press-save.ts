import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { confirmSave } from "./confirm-save";

const isEditing = (): boolean =>
  screen.queryByRole("button", { name: "ページモジュールを削除" }) !== null;

/** 押せるようにしてから、保存のボタンを押し、編集の画面では確認にも答える。 */
export const pressSave = async (): Promise<void> => {
  const save = await screen.findByRole("button", { name: "保存" });

  if (save.hasAttribute("disabled")) {
    await userEvent.type(
      screen.getByRole("textbox", { name: "タイトル" }),
      "!",
    );
  }

  const needsAnswer = isEditing();

  await userEvent.click(save);

  if (needsAnswer) await confirmSave();
};
