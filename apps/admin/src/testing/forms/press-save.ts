import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/** 押せるようにしてから、保存のボタンを押す。 */
export const pressSave = async (): Promise<void> => {
  const save = await screen.findByRole("button", { name: "保存" });

  if (save.hasAttribute("disabled")) {
    await userEvent.type(
      screen.getByRole("textbox", { name: "タイトル" }),
      "!",
    );
  }

  await userEvent.click(save);
};
