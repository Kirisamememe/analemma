import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import {
  MenuButton,
  type MenuButtonItem,
} from "@analemma/ui/primitives/overlays/popover/menu-button";

afterEach(cleanup);

type Level = "paragraph" | "2";

const ITEMS: readonly MenuButtonItem<Level>[] = [
  { id: "paragraph", label: "段落" },
  { id: "2", label: "見出し 2" },
];

const trigger = (): HTMLElement =>
  screen.getByRole("button", { name: "見出し" });

describe("MenuButton", () => {
  test("押した操作の値を渡し、一覧を閉じて、開いたボタンに focus を戻す", async () => {
    const onAction = mock((_id: Level) => {});
    render(<MenuButton items={ITEMS} label="見出し" onAction={onAction} />);

    await userEvent.click(trigger());
    await screen.findByRole("menu", { name: "見出し" });
    await userEvent.click(screen.getByRole("menuitem", { name: "見出し 2" }));

    expect(onAction.mock.calls).toEqual([["2"]]);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  test("押した操作を選んだままにせず、同じ操作を続けて押しても、また渡す", async () => {
    const onAction = mock((_id: Level) => {});
    render(<MenuButton items={ITEMS} label="見出し" onAction={onAction} />);

    for (const _ of [1, 2]) {
      await userEvent.click(trigger());
      await userEvent.click(
        await screen.findByRole("menuitem", { name: "見出し 2" }),
      );
    }

    expect(onAction.mock.calls).toEqual([["2"], ["2"]]);
  });

  test("Escape で、操作を選ばずに閉じる", async () => {
    const onAction = mock((_id: Level) => {});
    render(<MenuButton items={ITEMS} label="見出し" onAction={onAction} />);

    await userEvent.click(trigger());
    await screen.findByRole("menu", { name: "見出し" });
    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).toBeNull();
    expect(onAction).not.toHaveBeenCalled();
  });
});
