import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays/popover/action-menu";

afterEach(cleanup);

type Action = "publish" | "unpublish";

const ITEMS: readonly ActionMenuItem<Action>[] = [
  { id: "publish", label: "公開する", icon: "globe" },
  { id: "unpublish", label: "非公開にする", icon: "eye-off" },
];

const trigger = (): HTMLElement =>
  screen.getByRole("button", { name: /^「冬」の操作/v });

describe("ActionMenu", () => {
  test("選んだ操作の値を渡し、メニューを閉じて、開いたボタンに focus を戻す", async () => {
    const onAction = mock((_id: Action) => {});
    render(
      <ActionMenu items={ITEMS} label="「冬」の操作" onAction={onAction} />,
    );

    await userEvent.click(trigger());
    await screen.findByRole("menu", { name: "「冬」の操作" });
    await userEvent.click(
      screen.getByRole("menuitem", { name: "非公開にする" }),
    );

    expect(onAction.mock.calls).toEqual([["unpublish"]]);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  test("Escape で、操作を選ばずに閉じる", async () => {
    const onAction = mock((_id: Action) => {});
    render(
      <ActionMenu items={ITEMS} label="「冬」の操作" onAction={onAction} />,
    );

    await userEvent.click(trigger());
    await screen.findByRole("menu", { name: "「冬」の操作" });
    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).toBeNull();
    expect(onAction).not.toHaveBeenCalled();
  });

  test("送っている間は、待っていることを伝え、ボタンを押してもメニューを開かない", async () => {
    render(
      <ActionMenu
        items={ITEMS}
        label="「冬」の操作"
        onAction={() => {}}
        isPending
        pendingLabel="送信中"
      />,
    );

    await userEvent.click(trigger());

    expect(screen.getByRole("progressbar", { name: "送信中" })).toBeDefined();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
