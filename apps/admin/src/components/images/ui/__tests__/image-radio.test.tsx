import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, mock, test } from "bun:test";

import { ImageRadio } from "../image-radio";

afterEach(cleanup);

test("画像のタイトルを押すと選べ、選択済みの画像をラジオボタンで判別できる", async () => {
  const change = mock((): void => undefined);

  const image = (checked: boolean) => (
    <label htmlFor="picture">
      湖
      <ImageRadio
        id="picture"
        checked={checked}
        name="image"
        onChange={change}
      />
    </label>
  );

  const result = render(image(false));
  await userEvent.click(screen.getByText("湖"));
  expect(change).toHaveBeenCalledTimes(1);
  result.rerender(image(true));
  expect(
    screen.getByRole("radio", { name: "湖", checked: true }),
  ).toBeDefined();
});
