import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";
import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Popover } from "@analemma/ui/primitives/overlays/popover/popover";

afterEach(cleanup);

type OpenState = {
  /** 呼び出し元が決める、開いているか。 */
  isOpen?: boolean;
  /** 開閉が変わるときに呼ぶ関数。 */
  onOpenChange?: (isOpen: boolean) => void;
};

const renderPopover = (children: ReactNode, state: OpenState = {}) =>
  render(
    <Popover
      isOpen={state.isOpen}
      label="パネルの名前"
      trigger={<Button size="sm">開く</Button>}
      onOpenChange={state.onOpenChange}
    >
      {children}
    </Popover>,
  );

describe("Popover", () => {
  test("トリガーを押すとパネルを開き、Escape で閉じてトリガーへ focus を戻す", async () => {
    renderPopover(<p>パネルの中身</p>);

    const trigger = screen.getByRole("button", { name: "開く" });
    await userEvent.click(trigger);

    const dialog = await screen.findByRole("dialog", { name: "パネルの名前" });
    expect(within(dialog).getByText("パネルの中身")).toBeDefined();

    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  test("開閉を呼び出し元が決めるときは、開け閉めを関数で伝え、渡された開閉で描く", async () => {
    const onOpenChange = mock((_isOpen: boolean) => {});
    renderPopover(<p>パネルの中身</p>, { isOpen: false, onOpenChange });

    await userEvent.click(screen.getByRole("button", { name: "開く" }));

    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(screen.queryByRole("dialog")).toBeNull();

    cleanup();
    renderPopover(<p>パネルの中身</p>, { isOpen: true, onOpenChange });
    await screen.findByRole("dialog", { name: "パネルの名前" });
    await userEvent.keyboard("{Escape}");

    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});
