import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import {
  ActionMenu,
  type ActionMenuItem,
} from "@analemma/ui/primitives/overlays/popover/action-menu";

afterEach(cleanup);

type Action = "save" | "unpublish" | "delete";

const ITEMS: readonly ActionMenuItem<Action>[] = [
  {
    id: "save",
    label: "非公開で保存",
    icon: "eye-off",
    description: "題を付けると保存できます",
    isDisabled: true,
  },
  { id: "unpublish", label: "非公開にする", icon: "eye-off" },
  {
    id: "delete",
    label: "削除する",
    icon: "trash-2",
    danger: true,
    separated: true,
  },
];

const openMenu = async (
  items: readonly ActionMenuItem<Action>[],
  onAction: (id: Action) => void = () => {},
): Promise<HTMLElement> => {
  render(<ActionMenu items={items} label="「冬」の操作" onAction={onAction} />);
  await userEvent.click(screen.getByRole("button", { name: "「冬」の操作" }));

  return screen.findByRole("menu", { name: "「冬」の操作" });
};

describe("ActionMenu", () => {
  test("選んだ操作の値を渡し、メニューを閉じて、開いたボタンに focus を戻す", async () => {
    const onAction = mock((_id: Action) => {});
    await openMenu(ITEMS, onAction);

    await userEvent.click(screen.getByRole("menuitem", { name: "削除する" }));

    expect(onAction.mock.calls).toEqual([["delete"]]);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "「冬」の操作" }),
    );
  });

  test("押せない操作は、補足を説明として伝え、選んでも値を渡さない", async () => {
    const onAction = mock((_id: Action) => {});
    await openMenu(ITEMS, onAction);

    const save = screen.getByRole("menuitem", {
      name: "非公開で保存",
      description: "題を付けると保存できます",
    });

    await userEvent.click(save);

    expect(save.getAttribute("aria-disabled")).toBe("true");
    expect(onAction).not.toHaveBeenCalled();
  });

  test("Escape で、操作を選ばずに閉じる", async () => {
    const onAction = mock((_id: Action) => {});
    await openMenu(ITEMS, onAction);

    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).toBeNull();
    expect(onAction).not.toHaveBeenCalled();
  });

  test("区切りは前に操作があるときだけ入れ、先頭の操作の前には入れない", async () => {
    const menu = await openMenu(ITEMS);

    expect(within(menu).getAllByRole("separator")).toHaveLength(1);

    cleanup();
    const onlyDelete = await openMenu(ITEMS.slice(2));

    expect(within(onlyDelete).queryAllByRole("separator")).toHaveLength(0);
  });
});
