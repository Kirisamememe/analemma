import { act, screen } from "@testing-library/react";

/** ブラウザと同じように、入力欄の Enter で、フォームの外にあるものも含めて、そのフォームの送信のボタンを押す。 */
export const submitByEnter = (input: HTMLInputElement): void => {
  const submit = screen
    .getAllByRole<HTMLButtonElement>("button")
    .find((button) => button.type === "submit" && button.form === input.form);

  act(() => {
    submit?.click(); // 送信中は送信のボタンが無くなり、Enter では送られない
  });
};
