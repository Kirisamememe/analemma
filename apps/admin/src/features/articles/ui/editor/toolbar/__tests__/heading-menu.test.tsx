import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { HeadingMenu } from "../heading-menu";

afterEach(cleanup);

const OPTIONS = [
  { value: "paragraph", label: "段落" },
  { value: "2", label: "見出し 2" },
];

describe("HeadingMenu", () => {
  test("選んだ選択肢を知らせ、同じ選択肢を続けて選んでも、また知らせる", async () => {
    const user = userEvent.setup();
    const chosen: string[] = [];

    render(
      <HeadingMenu
        label="見出し"
        options={OPTIONS}
        onChoose={(value) => {
          chosen.push(value);
        }}
      />,
    );

    for (const _ of [1, 2]) {
      await user.click(screen.getByRole("button", { name: "見出し" }));
      await user.click(
        await screen.findByRole("menuitem", { name: "見出し 2" }),
      );
    }

    await waitFor(() => {
      expect(chosen).toEqual(["2", "2"]);
    });
  });
});
