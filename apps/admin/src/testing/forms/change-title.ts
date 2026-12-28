import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/** タイトルに1文字を足し、保存できる変更を作る。 */
export const changeTitle = async (): Promise<void> => {
  await userEvent.type(
    await screen.findByRole("textbox", { name: "タイトル" }),
    "!",
  );
};
