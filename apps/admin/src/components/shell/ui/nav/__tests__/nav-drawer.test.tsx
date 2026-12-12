import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitForElementToBeRemoved,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";
import { type ReactNode, useState } from "react";

import { NavDrawer } from "@/components/shell/ui/nav/nav-drawer";

afterEach(cleanup);

type Props = {
  /** 操作を送信しているか。 */
  isPending?: boolean;
};

const Drawer = ({ isPending = false }: Props): ReactNode => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <NavDrawer
      closeLabel="ナビを閉じる"
      heading="Stilus"
      isOpen={isOpen}
      isPending={isPending}
      label="ナビ"
      onOpenChange={setIsOpen}
      openLabel="ナビを開く"
    >
      ホーム
    </NavDrawer>
  );
};

const endSlide = (sheet: HTMLElement) => {
  fireEvent(sheet, new Event("scrollend", { bubbles: true }));
};

const openDrawer = async () => {
  await userEvent.click(screen.getByRole("button", { name: "ナビを開く" }));
  const sheet = await screen.findByRole("dialog", { name: "ナビ" });

  await new Promise<number>((resolve) => {
    requestAnimationFrame(resolve);
  });
  endSlide(sheet);

  return sheet;
};

test.each(["閉じるボタン", "Escape"])(
  "開くボタンで開き、%s で閉じる",
  async (action) => {
    render(<Drawer />);
    expect(screen.queryByRole("dialog")).toBeNull();

    const sheet = await openDrawer();
    expect(within(sheet).getByText("ホーム")).toBeDefined();

    if (action === "Escape") {
      await userEvent.keyboard("{Escape}");
    } else {
      await userEvent.click(
        within(sheet).getByRole("button", { name: "ナビを閉じる" }),
      );
    }

    endSlide(sheet);
    await waitForElementToBeRemoved(sheet);
  },
);

test("送信中は閉じるボタンと Escape を押してもナビを閉じない", async () => {
  const view = render(<Drawer />);
  const sheet = await openDrawer();
  view.rerender(<Drawer isPending />);

  const close = within(sheet).getByRole("button", { name: "ナビを閉じる" });
  expect(close).toHaveProperty("disabled", true);
  await userEvent.click(close);
  await userEvent.keyboard("{Escape}");
  endSlide(sheet);
  expect(screen.getByRole("dialog", { name: "ナビ" })).toBe(sheet);
});
